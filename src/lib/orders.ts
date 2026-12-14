import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, gte, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { CartLine } from "./cart";
import { db, type Tx } from "./db";
import { sendOrderConfirmation, sendOrderUpdate } from "./email";
import { label } from "./format";
import { quote } from "./pricing";
import { cartItems, coupons, orderEvents, orderItems, orders, products, settings, type Coupon, type Order, type OrderAddress, type OrderStatus } from "./schema";
import { getSettings } from "./settings";

export class OrderError extends Error {}

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const orderNumber = () => Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join("");
const HOLD_MINUTES = 45;

async function takeStock(tx: Tx, productId: number, quantity: number) {
  const done = await tx
    .update(products)
    .set({ stock: sql`${products.stock} - ${quantity}`, sold: sql`${products.sold} + ${quantity}` })
    .where(and(eq(products.id, productId), gte(products.stock, quantity)))
    .returning({ id: products.id });
  return done.length === 1;
}

async function returnStock(tx: Tx, orderId: number) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const i of items)
    if (i.productId)
      await tx
        .update(products)
        .set({ stock: sql`${products.stock} + ${i.quantity}`, sold: sql`max(0, ${products.sold} - ${i.quantity})` })
        .where(eq(products.id, i.productId));
}

export type PlaceOrderInput = {
  lines: CartLine[];
  visitorId: string;
  userId: number | null;
  email: string;
  phone: string;
  address: OrderAddress;
  gstin?: string;
  businessName?: string;
  note?: string;
  giftNote?: string;
  method: "cod" | "razorpay" | "test";
  coupon: Coupon | null;
};

export async function placeOrder(input: PlaceOrderInput): Promise<Order> {
  await releaseExpiredHolds();
  const s = await getSettings();
  const { lines } = input;
  if (!lines.length) throw new OrderError("Your bag is empty.");
  const cod = input.method === "cod";
  const q = quote(lines, s, { coupon: input.coupon, state: input.address.state, cod });
  if (cod && (!s.codEnabled || q.total > s.codLimit)) throw new OrderError("Cash on delivery is not available for this order. Please choose online payment.");

  const order = await db.transaction(async (tx) => {
    for (const l of lines) if (!(await takeStock(tx, l.productId, l.quantity))) throw new OrderError(`${l.name} has just sold out or has fewer pieces left. Please review your bag.`);
    if (q.couponCode) {
      const used = await tx
        .update(coupons)
        .set({ used: sql`${coupons.used} + 1` })
        .where(and(eq(coupons.code, q.couponCode), or(isNull(coupons.usageLimit), lt(coupons.used, coupons.usageLimit))))
        .returning({ id: coupons.id });
      if (!used.length) throw new OrderError("That discount code has just been fully used. Please remove it and try again.");
    }
    const [created] = await tx
      .insert(orders)
      .values({
        number: orderNumber(),
        accessToken: randomBytes(18).toString("base64url"),
        userId: input.userId,
        email: input.email,
        phone: input.phone,
        address: input.address,
        gstin: input.gstin || null,
        businessName: input.businessName || null,
        note: input.note || null,
        giftNote: input.giftNote || null,
        status: cod ? "placed" : "pending_payment",
        paymentMethod: input.method,
        subtotal: q.subtotal,
        discount: q.discount,
        couponCode: q.couponCode,
        shipping: q.shipping,
        codFee: q.codFee,
        tax: q.tax,
        total: q.total,
        visitorId: input.visitorId,
      })
      .returning();
    await tx.insert(orderItems).values(
      lines.map((l, i) => ({
        orderId: created.id, productId: l.productId, name: l.name, sku: l.sku, image: l.image, variant: l.variant,
        quantity: l.quantity, unitPrice: l.unitPrice, discount: q.lineDiscounts[i], hsn: l.hsn, gstRate: l.gstRate,
      })),
    );
    await tx.insert(orderEvents).values({
      orderId: created.id,
      status: created.status,
      message: cod ? "We have your order. Please keep the exact amount ready for the courier." : "Order started. Waiting for payment.",
    });
    if (cod) await tx.delete(cartItems).where(eq(cartItems.visitorId, input.visitorId));
    return created;
  });

  if (cod) await sendOrderConfirmation(order, await getOrderItems(order.id));
  return order;
}

export const getOrderItems = (orderId: number) => db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.id));

// Safe to call more than once: the checkout callback and the webhook can both arrive.
export async function markPaid(orderId: number, paymentId: string) {
  const result = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!o || o.paymentStatus !== "unpaid") return null;
    let held = o.stockHeld;
    if (!held) {
      // The hold expired before the payment landed. Try to take the stock back.
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
      const ids = items.flatMap((i) => (i.productId ? [i.productId] : []));
      const live = ids.length ? await tx.select({ id: products.id, stock: products.stock }).from(products).where(inArray(products.id, ids)) : [];
      const enough = items.every((i) => (live.find((p) => p.id === i.productId)?.stock ?? 0) >= i.quantity);
      if (enough) {
        for (const i of items) if (i.productId) await takeStock(tx, i.productId, i.quantity);
        held = true;
      } else {
        await tx.insert(orderEvents).values({ orderId, status: "placed", isPublic: false, message: "Payment arrived after the stock hold expired and a piece is no longer in stock. Contact the customer or refund." });
      }
    }
    const [paid] = await tx
      .update(orders)
      .set({ status: "placed", paymentStatus: "paid", gatewayPaymentId: paymentId, stockHeld: held })
      .where(eq(orders.id, orderId))
      .returning();
    await tx.insert(orderEvents).values({ orderId, status: "placed", message: "Payment received. We have your order." });
    if (o.visitorId) await tx.delete(cartItems).where(eq(cartItems.visitorId, o.visitorId));
    return paid;
  });
  if (result) await sendOrderConfirmation(result, await getOrderItems(orderId));
  return result;
}

// Unpaid online orders keep stock for a short while, then let it go.
export async function releaseExpiredHolds() {
  const cutoff = new Date(Date.now() - HOLD_MINUTES * 60_000);
  const stale = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.status, "pending_payment"), lte(orders.createdAt, cutoff)));
  for (const o of stale) await cancelOrder(o.id, "Payment was not completed in time, so this order was closed.", false);
}

export async function cancelOrder(orderId: number, message: string, notify = true) {
  const cancelled = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!o || o.status === "cancelled" || o.status === "delivered") return null;
    if (o.stockHeld) await returnStock(tx, orderId);
    if (o.couponCode) await tx.update(coupons).set({ used: sql`max(0, ${coupons.used} - 1)` }).where(eq(coupons.code, o.couponCode));
    const [row] = await tx.update(orders).set({ status: "cancelled", stockHeld: false }).where(eq(orders.id, orderId)).returning();
    await tx.insert(orderEvents).values({ orderId, status: "cancelled", message });
    return row;
  });
  if (cancelled && notify) await sendOrderUpdate(cancelled, message);
  return cancelled;
}

const DEFAULT_MESSAGE: Partial<Record<OrderStatus, string>> = {
  confirmed: "Your order is confirmed and is being prepared.",
  packed: "Your order has been checked and packed.",
  shipped: "Your order is on its way, fully insured.",
  out_for_delivery: "Your order is out for delivery today.",
  delivered: "Your order has been delivered.",
};

// GST invoice numbers run in sequence within a financial year (April to March).
async function nextInvoiceNumber(tx: Tx) {
  const now = new Date(Date.now() + 5.5 * 3_600_000);
  const start = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const fy = `${start}-${String(start + 1).slice(2)}`;
  const k = `invoiceSeq:${fy}`;
  const [row] = await tx.select().from(settings).where(eq(settings.key, k)).limit(1);
  const n = Number(row?.value ?? 0) + 1;
  await tx.insert(settings).values({ key: k, value: n }).onConflictDoUpdate({ target: settings.key, set: { value: n } });
  return `INV/${fy}/${String(n).padStart(4, "0")}`;
}

export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus,
  o: { message?: string; courier?: string; trackingNumber?: string; trackingUrl?: string } = {},
) {
  if (status === "cancelled") return cancelOrder(orderId, o.message || "Your order has been cancelled.");
  const message = o.message || DEFAULT_MESSAGE[status] || label(status);
  const updated = await db.transaction(async (tx) => {
    const [cur] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!cur) throw new OrderError("Order not found.");
    if (cur.status === "cancelled") throw new OrderError("A cancelled order cannot be reopened.");
    if (cur.status === "pending_payment") throw new OrderError("This order has not been paid yet.");
    const needsInvoice = !cur.invoiceNumber && ["confirmed", "packed", "shipped", "out_for_delivery", "delivered"].includes(status);
    const [row] = await tx
      .update(orders)
      .set({
        status,
        courier: o.courier || cur.courier,
        trackingNumber: o.trackingNumber || cur.trackingNumber,
        trackingUrl: o.trackingUrl || cur.trackingUrl,
        ...(needsInvoice ? { invoiceNumber: await nextInvoiceNumber(tx), invoicedAt: new Date() } : {}),
        ...(status === "delivered" ? { deliveredAt: new Date(), ...(cur.paymentMethod === "cod" && cur.paymentStatus === "unpaid" ? { paymentStatus: "paid" as const } : {}) } : {}),
      })
      .where(eq(orders.id, orderId))
      .returning();
    await tx.insert(orderEvents).values({ orderId, status, message });
    return row;
  });
  await sendOrderUpdate(updated, message);
  return updated;
}

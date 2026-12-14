"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ensureVisitorId, getUser } from "@/lib/auth";
import { getAppliedCoupon, getCart } from "@/lib/cart";
import { INDIAN_STATES } from "@/lib/constants";
import { db } from "@/lib/db";
import { addressSchema, emailField, optional, parseForm, typedValues, type FormState } from "@/lib/form";
import { cancelOrder, markPaid, OrderError, placeOrder } from "@/lib/orders";
import { createGatewayOrder, onlineMethod, testPaymentsEnabled, verifyCheckout } from "@/lib/payments";
import { allow } from "@/lib/rate-limit";
import { addresses, orders } from "@/lib/schema";

const schema = addressSchema.extend({
  email: emailField,
  payment: z.enum(["cod", "online"], "Choose how you want to pay."),
  gstin: z.string().trim().toUpperCase().refine((v) => !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), "Enter a 15-character GSTIN, or leave this empty.").optional(),
  businessName: optional(120),
  giftNote: optional(300),
  note: optional(500),
  saveAddress: z.string().optional(),
});

export async function checkout(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(schema, form);
  if (state) return state;
  const fail = (message: string, errors?: Record<string, string>): FormState => ({ ok: false, message, errors, values: typedValues(form) });
  if (!(INDIAN_STATES as readonly string[]).includes(data.state)) return fail("Please check the marked fields.", { state: "Choose a state from the list." });
  if (!(await allow("checkout", 15, 30))) return fail("Too many attempts. Please wait a few minutes.");

  const method = data.payment === "cod" ? "cod" : onlineMethod();
  if (!method) return fail("Online payment is not set up yet. Please choose cash on delivery.");

  const user = await getUser();
  const cart = await getCart();
  if (!cart.lines.length) redirect("/cart");
  if (cart.lines.some((l) => !l.available)) return fail("Something in your bag is no longer available. Please review your bag.");
  const { coupon } = await getAppliedCoupon(cart.subtotal);
  const address = { name: data.name, phone: data.phone, line1: data.line1, line2: data.line2 ?? null, city: data.city, state: data.state, pincode: data.pincode };

  let target: string;
  try {
    const order = await placeOrder({
      lines: cart.lines, visitorId: await ensureVisitorId(), userId: user?.id ?? null, email: data.email, phone: data.phone, address,
      gstin: data.gstin, businessName: data.businessName, note: data.note, giftNote: data.giftNote, method, coupon: coupon ?? null,
    });
    if (method === "razorpay") {
      try {
        const gateway = await createGatewayOrder(order.total, order.number);
        await db.update(orders).set({ gatewayOrderId: gateway.id }).where(eq(orders.id, order.id));
      } catch (e) {
        await cancelOrder(order.id, "The payment page could not be opened.", false);
        throw e;
      }
    }
    if (user && data.saveAddress) {
      const own = await db.select().from(addresses).where(eq(addresses.userId, user.id));
      if (own.length < 20 && !own.some((a) => a.line1 === data.line1 && a.pincode === data.pincode)) await db.insert(addresses).values({ ...address, userId: user.id, isDefault: own.length === 0 });
    }
    target = method === "cod" ? `/order/${order.number}?key=${order.accessToken}&placed=1` : `/checkout/pay/${order.accessToken}`;
  } catch (e) {
    if (e instanceof OrderError) return fail(e.message);
    console.error("Checkout failed:", e);
    return fail("We could not start your order. You have not been charged. Please try again.");
  }
  if (method === "cod") (await cookies()).delete("coupon");
  revalidatePath("/", "layout");
  redirect(target);
}

async function finish(o: { number: string; accessToken: string }): Promise<never> {
  (await cookies()).delete("coupon");
  revalidatePath("/", "layout");
  redirect(`/order/${o.number}?key=${o.accessToken}&placed=1`);
}

export async function confirmRazorpay(accessToken: string, paymentId: string, signature: string) {
  const [o] = await db.select().from(orders).where(eq(orders.accessToken, String(accessToken))).limit(1);
  // The gateway order id comes from our own record, so a signature from another order cannot be reused.
  if (!o?.gatewayOrderId || !verifyCheckout(o.gatewayOrderId, String(paymentId), String(signature)))
    return { ok: false, message: "We could not confirm this payment. If money was taken, it will show on your order shortly." };
  await markPaid(o.id, String(paymentId));
  return finish(o);
}

export async function confirmTestPayment(accessToken: string) {
  if (!testPaymentsEnabled()) return { ok: false, message: "Test payments are turned off." };
  const [o] = await db.select().from(orders).where(and(eq(orders.accessToken, String(accessToken)), eq(orders.paymentMethod, "test"))).limit(1);
  if (!o) return { ok: false, message: "We could not find that order." };
  if (o.status === "cancelled") return { ok: false, message: "This order was closed because payment took too long. Please place it again." };
  await markPaid(o.id, `test_${Date.now()}`);
  return finish(o);
}

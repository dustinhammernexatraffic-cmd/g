import "server-only";
import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { getVisitorId } from "./auth";
import { db } from "./db";
import { couponProblem, variantPrice } from "./pricing";
import { cartItems, coupons, productImages, products, wishlistItems } from "./schema";

export type CartLine = Awaited<ReturnType<typeof getCart>>["lines"][number];

export const getCart = cache(async () => {
  const visitorId = await getVisitorId();
  const rows = visitorId
    ? await db
        .select({ item: cartItems, product: products })
        .from(cartItems)
        .innerJoin(products, eq(products.id, cartItems.productId))
        .where(eq(cartItems.visitorId, visitorId))
        .orderBy(asc(cartItems.createdAt), asc(cartItems.id))
    : [];
  const images = rows.length
    ? await db.select().from(productImages).where(inArray(productImages.productId, rows.map((r) => r.product.id))).orderBy(asc(productImages.sort))
    : [];
  // Two variants of one product share its stock.
  const wanted = new Map<number, number>();
  for (const r of rows) wanted.set(r.product.id, (wanted.get(r.product.id) ?? 0) + r.item.quantity);

  const lines = rows.map(({ item, product }) => ({
    id: item.id,
    productId: product.id,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    image: images.find((i) => i.productId === product.id)?.url ?? null,
    variant: item.variant,
    quantity: item.quantity,
    unitPrice: variantPrice(product.price, product.options, item.variant),
    comparePrice: product.comparePrice,
    gstRate: product.gstRate,
    hsn: product.hsn,
    stock: product.stock,
    available: product.status === "active" && product.stock >= (wanted.get(product.id) ?? 0),
  }));
  return { visitorId, lines, count: lines.reduce((n, l) => n + l.quantity, 0), subtotal: lines.reduce((n, l) => n + l.unitPrice * l.quantity, 0) };
});

export async function getAppliedCoupon(subtotal: number) {
  const code = (await cookies()).get("coupon")?.value;
  if (!code) return { coupon: null, problem: null };
  const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  const problem = couponProblem(coupon, subtotal);
  return { coupon: problem ? null : coupon, problem: problem ? `${code}: ${problem}` : null };
}

export const getHeaderCounts = cache(async () => {
  const visitorId = await getVisitorId();
  if (!visitorId) return { cart: 0, wishlist: 0 };
  const [[c], [w]] = await Promise.all([
    db.select({ n: sql<number>`coalesce(sum(${cartItems.quantity}), 0)` }).from(cartItems).where(eq(cartItems.visitorId, visitorId)),
    db.select({ n: count() }).from(wishlistItems).where(eq(wishlistItems.visitorId, visitorId)),
  ]);
  return { cart: Number(c.n), wishlist: w.n };
});

export const getWishlistIds = cache(async () => {
  const visitorId = await getVisitorId();
  if (!visitorId) return new Set<number>();
  const rows = await db.select({ id: wishlistItems.productId }).from(wishlistItems).where(and(eq(wishlistItems.visitorId, visitorId)));
  return new Set(rows.map((r) => r.id));
});

"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { cookieOptions, ensureVisitorId, getVisitorId } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { pieceName } from "@/lib/format";
import type { FormState } from "@/lib/form";
import { couponProblem } from "@/lib/pricing";
import { allow } from "@/lib/rate-limit";
import { cartItems, coupons, products, wishlistItems } from "@/lib/schema";

const refreshAll = () => revalidatePath("/", "layout");
type Result = { ok: boolean; message: string };

export async function addToCart(productId: number, variant: Record<string, string> = {}, quantity = 1): Promise<Result> {
  const [p] = await db.select().from(products).where(and(eq(products.id, Number(productId) || 0), eq(products.status, "active"))).limit(1);
  if (!p) return { ok: false, message: "This piece is no longer available." };
  if (p.stock < 1) return { ok: false, message: "This piece is sold out." };

  const chosen: Record<string, string> = {};
  for (const o of p.options) {
    const v = variant?.[o.name];
    if (!v || !o.values.some((x) => x.label === v)) return { ok: false, message: `Please choose: ${o.name.toLowerCase()}.` };
    chosen[o.name] = v;
  }
  const add = Math.max(1, Math.min(20, Math.floor(Number(quantity)) || 1));
  const visitorId = await ensureVisitorId();
  const mine = await db.select().from(cartItems).where(and(eq(cartItems.visitorId, visitorId), eq(cartItems.productId, p.id)));
  const inBag = mine.reduce((n, i) => n + i.quantity, 0);
  if (inBag + add > p.stock) return { ok: false, message: inBag ? `You already have ${inBag} in your bag, and there are only ${p.stock} in stock.` : `Only ${p.stock} in stock.` };

  const same = mine.find((i) => JSON.stringify(i.variant) === JSON.stringify(chosen));
  if (same) await db.update(cartItems).set({ quantity: same.quantity + add }).where(eq(cartItems.id, same.id));
  else await db.insert(cartItems).values({ visitorId, productId: p.id, variant: chosen, quantity: add });
  refreshAll();
  return { ok: true, message: `${pieceName(p.name)} is in your bag.` };
}

export async function setQuantity(itemId: number, quantity: number): Promise<Result> {
  const visitorId = await getVisitorId();
  if (!visitorId) return { ok: false, message: "Your bag is empty." };
  const mine = and(eq(cartItems.id, Number(itemId) || 0), eq(cartItems.visitorId, visitorId));
  const q = Math.floor(Number(quantity)) || 0;
  if (q < 1) {
    await db.delete(cartItems).where(mine);
    refreshAll();
    return { ok: true, message: "Removed from your bag." };
  }
  const [row] = await db.select({ stock: products.stock }).from(cartItems).innerJoin(products, eq(products.id, cartItems.productId)).where(mine).limit(1);
  if (!row) return { ok: false, message: "That item is no longer in your bag." };
  if (q > row.stock) return { ok: false, message: `Only ${row.stock} in stock.` };
  await db.update(cartItems).set({ quantity: q }).where(mine);
  refreshAll();
  return { ok: true, message: "Bag updated." };
}

export async function toggleWishlist(productId: number): Promise<Result & { saved: boolean }> {
  const id = Number(productId) || 0;
  const visitorId = await ensureVisitorId();
  const removed = await db.delete(wishlistItems).where(and(eq(wishlistItems.visitorId, visitorId), eq(wishlistItems.productId, id))).returning();
  let saved = false;
  if (!removed.length) {
    const [p] = await db.select({ id: products.id }).from(products).where(eq(products.id, id)).limit(1);
    if (!p) return { ok: false, saved: false, message: "This piece is no longer available." };
    await db.insert(wishlistItems).values({ visitorId, productId: id }).onConflictDoNothing();
    saved = true;
  }
  refreshAll();
  return { ok: true, saved, message: saved ? "Saved to your wishlist." : "Removed from your wishlist." };
}

export async function applyCoupon(_: FormState, form: FormData): Promise<FormState> {
  const code = String(form.get("code") ?? "").trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, message: "Enter a code first." };
  if (!(await allow("coupon", 20, 10))) return { ok: false, message: "Too many tries. Please wait a few minutes." };
  const { subtotal } = await getCart();
  const [c] = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  const problem = couponProblem(c, subtotal);
  if (problem) return { ok: false, message: problem, values: { code } };
  (await cookies()).set("coupon", code, cookieOptions(7));
  refreshAll();
  return { ok: true, message: `${code} applied.` };
}

export async function removeCoupon() {
  (await cookies()).delete("coupon");
  refreshAll();
}

import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { Crumbs } from "@/components/ui/bits";
import { getUser } from "@/lib/auth";
import { getAppliedCoupon, getCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { onlineMethod } from "@/lib/payments";
import { addresses } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout() {
  const [cart, s, user] = await Promise.all([getCart(), getSettings(), getUser()]);
  if (!cart.lines.length) redirect("/cart");
  const blocked = cart.lines.some((l) => !l.available);
  const [{ coupon, problem }, saved] = await Promise.all([getAppliedCoupon(cart.subtotal), user ? db.select().from(addresses).where(eq(addresses.userId, user.id)).orderBy(desc(addresses.isDefault)) : []]);
  return (
    <div className="wrap pt-6 pb-16 md:pt-8 md:pb-24">
      <Crumbs items={[{ label: "Your bag", href: "/cart" }, { label: "Checkout" }]} />
      <h1 className="h1 mt-6">Checkout</h1>
      {blocked ? (
        <p className="mt-6 text-lg">Something in your bag is no longer available. <Link href="/cart" className="link">Review your bag</Link></p>
      ) : (
        <CheckoutForm
          lines={cart.lines} coupon={coupon ?? null} couponProblem={problem} addresses={saved} online={onlineMethod()} user={user && { name: user.name, email: user.email, phone: user.phone }}
          settings={{ freeShippingOver: s.freeShippingOver, shippingStandard: s.shippingStandard, shippingRemote: s.shippingRemote, codFee: s.codFee, codEnabled: s.codEnabled, codLimit: s.codLimit }}
        />
      )}
    </div>
  );
}

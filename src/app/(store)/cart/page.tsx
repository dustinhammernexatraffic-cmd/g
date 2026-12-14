import type { Metadata } from "next";
import Link from "next/link";
import { CartLines } from "@/components/cart/cart-lines";
import { CouponForm } from "@/components/cart/coupon-form";
import { Totals } from "@/components/cart/totals";
import { ProductGrid } from "@/components/product-card";
import { Crumbs, Empty } from "@/components/ui/bits";
import { LockSimpleIcon } from "@/components/ui/icons";
import { getAppliedCoupon, getCart } from "@/lib/cart";
import { pick } from "@/lib/catalog";
import { money, plural } from "@/lib/format";
import { quote } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function Cart() {
  const [cart, s] = await Promise.all([getCart(), getSettings()]);
  const { coupon, problem } = await getAppliedCoupon(cart.subtotal);
  const q = quote(cart.lines, s, { coupon });
  const toFree = s.freeShippingOver - (q.subtotal - q.discount);
  if (!cart.lines.length) {
    const ideas = await pick({ collection: "bestsellers" }, 4);
    return (
      <div className="wrap py-10 md:py-14">
        <Empty title="Your bag is empty" text="Add a stone or a piece of jewellery and it will wait for you here." href="/shop" cta="Browse the shop" />
        <h2 className="h3 mt-16 mb-7">Popular right now</h2>
        <ProductGrid items={ideas} className="grid-cols-2 lg:grid-cols-4" />
      </div>
    );
  }
  return (
    <div className="wrap pt-6 pb-16 md:pt-8 md:pb-24">
      <Crumbs items={[{ label: "Your bag" }]} />
      <h1 className="h1 mt-6">Your bag</h1>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-16">
        <div><p className="sr-only">{plural(cart.count, "item")}</p><CartLines lines={cart.lines} /></div>
        <aside aria-label="Summary" className="cut-lg grid gap-6 bg-ivory p-6 md:p-8 lg:sticky lg:top-28">
          <h2 className="h3">Summary</h2>
          <CouponForm applied={q.couponCode} problem={problem} />
          <Totals q={q} shippingNote={q.shipping ? "Final rate depends on your state" : undefined} />
          {q.shipping > 0 && toFree > 0 && <p className="text-[0.95rem] text-soft">Add {money(toFree)} more for free shipping.</p>}
          {cart.lines.every((l) => l.available) ? <Link href="/checkout" className="btn btn-primary min-h-14"><LockSimpleIcon size={18} /> Go to checkout</Link> : <p className="error">Please fix the marked pieces before you check out.</p>}
          <p className="text-center"><Link href="/shop" className="link">Keep shopping</Link></p>
        </aside>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { Empty, PageHead } from "@/components/ui/bits";
import { getUser } from "@/lib/auth";
import { getWishlistIds } from "@/lib/cart";
import { cardsByIds } from "@/lib/catalog";
import { plural } from "@/lib/format";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function Wishlist() {
  const [ids, user] = await Promise.all([getWishlistIds(), getUser()]);
  const items = await cardsByIds([...ids].reverse());
  return (
    <>
      <PageHead title="Wishlist" text={items.length ? plural(items.length, "saved piece") : undefined} crumbs={[{ label: "Wishlist" }]} />
      <div className="wrap py-10 md:py-14">
        {!user && items.length > 0 && <p className="mb-8 text-soft"><Link href="/login?next=/wishlist" className="link">Sign in</Link> to keep this list on all your devices.</p>}
        {items.length ? <ProductGrid items={items} compare /> : <Empty title="Nothing saved yet" text="Tap the heart on any piece to keep it here while you decide." href="/shop" cta="Browse the shop" />}
      </div>
    </>
  );
}

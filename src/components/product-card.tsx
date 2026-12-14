import Image from "next/image";
import Link from "next/link";
import type { Card } from "@/lib/catalog";
import { pieceName } from "@/lib/format";
import { CompareToggle, QuickAdd, WishlistButton } from "./card-actions";
import { Price, Stars } from "./ui/bits";

export const specLine = (p: Card) =>
  (p.kind === "jewellery"
    ? [p.purity && p.metal ? `${p.purity} ${p.metal.toLowerCase()}` : p.metal, p.gemstone]
    : [p.carat ? `${p.carat} ct` : p.grams ? `${p.grams} g` : null, p.shape, p.creation]
  ).filter(Boolean).join(", ");

export function ProductCard({ p, compare, priority, sizes = "(min-width: 1280px) 20rem, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" }: { p: Card; compare?: boolean; priority?: boolean; sizes?: string }) {
  const [a, b] = p.images;
  return (
    <article className="group relative flex flex-col">
      <div className="cut relative aspect-square overflow-hidden bg-ivory-200">
        {a && <Image src={a.url} alt={a.alt} fill sizes={sizes} priority={priority} className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]" />}
        {b && <Image src={b.url} alt="" fill sizes={sizes} className="object-cover opacity-0 transition duration-700 ease-out group-hover:opacity-100 max-md:hidden" />}
        <div className="absolute top-2 right-2 z-10"><WishlistButton id={p.id} name={p.name} /></div>
      </div>
      <div className="mt-3.5 flex flex-1 items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="leading-snug font-medium">
            <Link href={`/product/${p.slug}`} className="after:absolute after:inset-x-0 after:top-0 after:aspect-square group-hover:underline group-hover:decoration-champagne-600/60 group-hover:underline-offset-4">{pieceName(p.name)}</Link>
          </h3>
          <p className="mt-0.5 text-[0.95rem] leading-snug text-soft">{specLine(p)}</p>
          <p className="mt-1.5 leading-snug"><Price price={p.price} was={p.comparePrice} /></p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 text-[0.9rem] text-soft">
            {p.reviewCount > 0 && <span className="inline-flex items-center gap-1"><Stars value={p.rating} size={14} /> {p.reviewCount}</span>}
            {p.stock < 1 ? <span className="font-medium text-danger">Sold out</span> : p.certified ? <span className="text-emerald">Certified</span> : null}
          </p>
          {compare && <CompareToggle id={p.id} name={p.name} className="mt-0.5" />}
        </div>
        <QuickAdd id={p.id} name={p.name} slug={p.slug} hasOptions={p.hasOptions} soldOut={p.stock < 1} />
      </div>
    </article>
  );
}

export const ProductGrid = ({ items, compare, priority = 0, className = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" }: { items: Card[]; compare?: boolean; priority?: number; className?: string }) => (
  <div className={`grid gap-x-4 gap-y-10 md:gap-x-6 md:gap-y-12 ${className}`}>
    {items.map((p, i) => <ProductCard key={p.id} p={p} compare={compare} priority={i < priority} />)}
  </div>
);

import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { BeliefNote, PageHead } from "@/components/ui/bits";
import { byStone, getCategories } from "@/lib/catalog";
import { ZODIAC } from "@/lib/constants";

export const metadata: Metadata = { title: "Zodiac gemstone finder", description: "See the gemstones traditionally linked with each zodiac sign." };

export default async function ZodiacFinder({ searchParams }: { searchParams: Promise<{ sign?: string }> }) {
  const want = (await searchParams).sign;
  const z = ZODIAC.find((x) => x.sign.toLowerCase() === want?.toLowerCase());
  const cats = await getCategories();
  const names = z?.slugs.map((s) => cats.find((c) => c.slug === s && c.parentId)?.name).filter(Boolean) ?? [];
  const items = z ? await byStone(z.slugs) : [];
  return (
    <>
      <PageHead title="Zodiac finder" text="Choose a sign to see the stones that tradition links with it and its ruling planet." crumbs={[{ label: "Zodiac finder" }]}>
        <BeliefNote className="mt-5 border-l-2 border-champagne-600 pl-4 text-soft" />
      </PageHead>
      <div className="wrap py-10 md:py-14">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-6">
          {ZODIAC.map((x) => (
            <li key={x.sign}>
              <Link href={`/finder/zodiac?sign=${x.sign.toLowerCase()}`} scroll={false} aria-current={x === z ? "true" : undefined} className="cut flex h-full flex-col border border-navy/20 p-4 transition-colors hover:border-navy aria-[current=true]:border-navy aria-[current=true]:bg-navy aria-[current=true]:text-white">
                <span className="font-display text-xl leading-tight">{x.sign}</span>
                <span className="opacity-75">{x.rashi}</span>
                <span className="mt-2 text-[0.95rem] opacity-75">{x.dates}</span>
              </Link>
            </li>
          ))}
        </ul>
        {z ? (
          <div aria-live="polite" className="mt-14">
            <h2 className="h2">{z.sign} and {z.ruler}</h2>
            <p className="mt-3 mb-9 max-w-[62ch] text-soft">By tradition, {z.sign} is ruled by {z.ruler}, and the stones chosen for it are {names.join(" and ").toLowerCase()}. Jyotish practice uses the moon sign and the full birth chart, so many people ask an astrologer before they buy.</p>
            {items.length ? <ProductGrid items={items} /> : <p className="text-soft">Nothing is in stock for this sign. <Link href="/consultation" className="link">Ask us to find a stone</Link>.</p>}
          </div>
        ) : <p className="mt-10 text-soft">The dates above follow the sun signs used in the West. Your rashi, based on the moon, may be different.</p>}
      </div>
    </>
  );
}

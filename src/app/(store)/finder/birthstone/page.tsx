import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { PageHead } from "@/components/ui/bits";
import { byStone } from "@/lib/catalog";
import { BIRTHSTONES, MONTHS } from "@/lib/constants";
import { stoneImage } from "@/lib/photos";

export const metadata: Metadata = { title: "Birthstone finder", description: "Find the birthstone for any month, with loose stones and jewellery to match." };

export default async function BirthstoneFinder({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const m = Number((await searchParams).month);
  const month = m >= 1 && m <= 12 ? Math.floor(m) : new Date().getMonth() + 1;
  const b = BIRTHSTONES[month - 1];
  const items = await byStone(b.slugs);
  return (
    <>
      <PageHead title="Birthstone finder" text="Pick a month. This is the list that the jewellery trade uses today, and some months have more than one stone." crumbs={[{ label: "Birthstone finder" }]} />
      <div className="wrap py-10 md:py-14">
        <nav aria-label="Months">
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:gap-3 lg:grid-cols-12">
            {BIRTHSTONES.map((x) => (
              <li key={x.month}>
                <Link href={`/finder/birthstone?month=${x.month}`} scroll={false} aria-current={x.month === month ? "true" : undefined} className="group block text-center">
                  <span className="cut relative block aspect-square overflow-hidden bg-ivory-200 transition-opacity group-hover:opacity-100 group-aria-[current=true]:opacity-100 sm:opacity-75"><Image src={stoneImage(x.image, x.month === month ? "navy" : "ivory")} alt="" fill sizes="(min-width: 1024px) 7rem, 25vw" className="object-cover" /></span>
                  <span className="mt-1.5 block leading-tight group-aria-[current=true]:font-semibold">{MONTHS[x.month - 1].slice(0, 3)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-12 grid items-center gap-8 md:mt-16 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-14">
          <div className="cut-lg relative aspect-square overflow-hidden bg-navy"><Image key={b.image} src={stoneImage(b.image, "navy")} alt={b.stone} fill sizes="(min-width: 768px) 34rem, 100vw" className="enter object-cover" /></div>
          <div>
            <p className="text-lg text-soft">{MONTHS[month - 1]}</p>
            <h2 className="h1">{b.stone}</h2>
            <p className="mt-4 max-w-[46ch] text-lg text-soft">{b.note}</p>
          </div>
        </div>
        <h2 className="h3 mt-16 mb-7">{MONTHS[month - 1]} stones and jewellery</h2>
        {items.length ? <ProductGrid items={items} /> : <p className="text-soft">We have nothing listed for this month right now. <Link href="/consultation" className="link">Ask us to find a stone</Link>.</p>}
      </div>
    </>
  );
}

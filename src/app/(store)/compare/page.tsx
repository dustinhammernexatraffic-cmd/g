import type { Metadata } from "next";
import { CompareSync } from "@/components/compare-sync";
import { PageHead } from "@/components/ui/bits";
import { productsByIds, toCards } from "@/lib/catalog";
import { money } from "@/lib/format";
import type { Product } from "@/lib/schema";

export const metadata: Metadata = { title: "Compare", robots: { index: false } };

const ROWS: [string, (p: Product) => string | null | undefined][] = [
  ["Price", (p) => money(p.price)], ["Gemstone", (p) => p.gemstone], ["Weight", (p) => [p.carat && `${p.carat} ct`, p.grams && `${p.grams} g`].filter(Boolean).join(", ")], ["Shape", (p) => p.shape], ["Colour", (p) => p.colour], ["Size", (p) => p.dimensions],
  ["Natural or lab-grown", (p) => p.creation], ["Treatment", (p) => p.treatment], ["Origin", (p) => p.origin], ["Certificate", (p) => (p.certified ? "Included" : p.gemstone ? "Not included" : null)], ["Metal", (p) => [p.purity, p.metal?.toLowerCase()].filter(Boolean).join(" ")],
  ["Availability", (p) => (p.stock > 0 ? "In stock" : "Sold out")],
];

export default async function Compare({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const ids = ((await searchParams).ids ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 4);
  const rows = await productsByIds(ids);
  const cards = await toCards(rows);
  const table = ROWS.map(([label, get]) => ({ label, values: rows.map((p) => get(p) || "") })).filter((r) => r.values.some(Boolean));
  return (
    <>
      <PageHead title="Compare" text="Put up to four pieces side by side. Rows that differ are in bold." crumbs={[{ label: "Compare" }]} />
      <div className="wrap py-10 md:py-14"><CompareSync cards={cards} table={table} /></div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { FinderForm, type Question } from "@/components/finder-form";
import { ProductGrid } from "@/components/product-card";
import { PageHead } from "@/components/ui/bits";
import { allActive, toCards } from "@/lib/catalog";
import { MONTHS } from "@/lib/constants";
import type { Product } from "@/lib/schema";

export const metadata: Metadata = { title: "Gift finder", description: "Find a jewellery or gemstone gift by person, occasion and budget." };

const BUDGETS: Record<string, [number, number]> = { a: [0, 3000], b: [3000, 10000], c: [10000, 50000], d: [50000, Infinity] };
const QUESTIONS: Question[] = [
  { key: "who", label: "Who is it for?", options: [{ value: "women", label: "Her" }, { value: "men", label: "Him" }, { value: "anyone", label: "Anyone" }] },
  { key: "why", label: "What is the occasion?", options: [{ value: "birthday", label: "Birthday" }, { value: "wedding", label: "Wedding" }, { value: "anniversary", label: "Anniversary" }, { value: "festival", label: "Festival" }, { value: "thanks", label: "Just because" }] },
  { key: "budget", label: "How much would you like to spend?", options: [{ value: "a", label: "Up to ₹3,000" }, { value: "b", label: "₹3,000 to ₹10,000" }, { value: "c", label: "₹10,000 to ₹50,000" }, { value: "d", label: "Over ₹50,000" }] },
  { key: "month", label: "Birth month, if you know it", options: MONTHS.map((label, i) => ({ value: String(i + 1), label })) },
];

export default async function GiftFinder({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const answered = QUESTIONS.filter((x) => q[x.key]).length;
  const budget = BUDGETS[q.budget ?? ""];
  // Rings need an exact size, so they rank lower as gifts unless the occasion calls for one.
  const score = (p: Product) =>
    (p.tags.includes("gift") ? 4 : 0) + (q.month && p.birthMonth === Number(q.month) ? 9 : 0) + (p.jewelleryType === "Ring" ? (q.why === "wedding" || q.why === "anniversary" ? 1 : -3) : 0) +
    (q.why === "wedding" && /set|bangle|necklace/i.test(p.jewelleryType ?? "") ? 4 : 0) + (q.why === "anniversary" && /diamond|ruby|pearl/i.test(p.gemstone ?? "") ? 3 : 0) + (q.why === "festival" && /gold/i.test(p.metal ?? "") ? 3 : 0) + Math.min(3, p.sold / 12);
  const fits = (p: Product) =>
    p.kind !== "gemstone" && (!budget || (p.price / 100 >= budget[0] && p.price / 100 <= budget[1])) && (q.who === "women" ? p.gender !== "men" : q.who === "men" ? p.gender === "men" || p.gender === "unisex" : q.who === "anyone" ? p.gender === "unisex" : true);
  const items = answered ? await toCards((await allActive()).filter(fits).sort((a, b) => score(b) - score(a)).slice(0, 9)) : [];

  return (
    <>
      <PageHead title="Gift finder" text="Tell us a little about the person and we will suggest up to nine pieces." crumbs={[{ label: "Gift finder" }]} />
      <div className="wrap grid items-start gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28"><FinderForm questions={QUESTIONS} /></div>
        <div aria-live="polite">
          {items.length ? (
            <>
              <h2 className="h3 mb-2">Our suggestions</h2>
              <p className="mb-8 text-soft">You can add a gift note at checkout.</p>
              <ProductGrid items={items} className="grid-cols-2 xl:grid-cols-3" />
            </>
          ) : (
            <div className="cut-lg bg-ivory p-8 md:p-12"><h2 className="h3">{answered ? "Nothing fits all of that" : "Gift ideas will appear here"}</h2><p className="mt-2 max-w-[46ch] text-soft">{answered ? "Try another budget" : "Start with any question"}, or <Link href="/consultation" className="link">ask a person for help</Link>.</p></div>
          )}
        </div>
      </div>
    </>
  );
}

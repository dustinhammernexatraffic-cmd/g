import type { Metadata } from "next";
import Link from "next/link";
import { FinderForm, type Question } from "@/components/finder-form";
import { ProductGrid } from "@/components/product-card";
import { BeliefNote, PageHead } from "@/components/ui/bits";
import { allActive, toCards } from "@/lib/catalog";
import { plural } from "@/lib/format";
import type { Product } from "@/lib/schema";

export const metadata: Metadata = { title: "Gemstone finder", description: "Answer four short questions and see the stones that fit your use, colour and budget." };

// Mohs hardness of the stones in the catalogue. Seven and above copes with daily wear.
const HARD: Record<string, number> = {
  Diamond: 10, Ruby: 9, "Blue Sapphire": 9, "Yellow Sapphire": 9, Alexandrite: 8.5, "Cat's Eye": 8.5, Spinel: 8, Topaz: 8, "Blue Topaz": 8, Emerald: 7.5, Aquamarine: 7.5, Tourmaline: 7.5, Hessonite: 7, Garnet: 7, Amethyst: 7, Citrine: 7,
  "Clear Quartz": 7, "Smoky Quartz": 7, "Rose Quartz": 7, "Tiger's Eye": 7, Carnelian: 7, Agate: 7, "Black Onyx": 7, Bloodstone: 7, Jade: 6.5, Peridot: 6.5, Tanzanite: 6.5, Sunstone: 6.5, Moonstone: 6, Labradorite: 6, Amazonite: 6, Opal: 6, Turquoise: 5.5, "Lapis Lazuli": 5.5, Fluorite: 4, Malachite: 3.5, "Red Coral": 3.5, "Natural Pearl": 2.5,
};
const COLOURS: Record<string, RegExp> = { blue: /blue|violet|teal/i, green: /green/i, red: /red|pink|orange/i, yellow: /yellow|gold|orange|honey|brown/i, purple: /purple|violet|lilac/i, white: /white|colourless|clear|cream|rainbow|multi/i, black: /black|grey/i };
const BUDGETS: Record<string, [number, number]> = { a: [0, 5000], b: [5000, 25000], c: [25000, 100000], d: [100000, Infinity] };

const QUESTIONS: Question[] = [
  { key: "use", label: "What is the stone for?", options: [{ value: "ring", label: "A ring for every day" }, { value: "pendant", label: "A pendant or earrings" }, { value: "tradition", label: "Astrology or tradition" }, { value: "collect", label: "A collection" }] },
  { key: "colour", label: "Which colour do you like?", options: [["blue", "Blue"], ["green", "Green"], ["red", "Red or pink"], ["yellow", "Yellow or gold"], ["purple", "Purple"], ["white", "White or clear"], ["black", "Black or grey"]].map(([value, label]) => ({ value, label })) },
  { key: "budget", label: "What is your budget?", options: [{ value: "a", label: "Up to ₹5,000" }, { value: "b", label: "₹5,000 to ₹25,000" }, { value: "c", label: "₹25,000 to ₹1 lakh" }, { value: "d", label: "Over ₹1 lakh" }] },
  { key: "report", label: "Do you need a laboratory report?", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "It does not matter" }] },
];

export default async function GemstoneFinder({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const answered = QUESTIONS.filter((x) => q[x.key]).length;
  const colour = COLOURS[q.colour ?? ""];
  const budget = BUDGETS[q.budget ?? ""];
  const fits = (p: Product) =>
    p.kind === "gemstone" &&
    (q.use !== "ring" || (HARD[p.gemstone ?? ""] ?? 0) >= 7) &&
    (q.use !== "tradition" || Boolean(p.planet)) &&
    (!colour || colour.test(p.colour ?? "")) &&
    (!budget || (p.price / 100 >= budget[0] && p.price / 100 <= budget[1])) &&
    (q.report !== "yes" || p.certified);
  const found = answered ? (await allActive()).filter(fits) : [];
  const items = await toCards(found.slice(0, 12));
  const advice = { ring: "A daily ring takes knocks, so we only show stones with a hardness of 7 or more.", tradition: "These are the stones linked with the nine grahas in Jyotish tradition.", pendant: "Pendants and earrings get little wear, so softer stones are fine too.", collect: "For a collection, look at cut and clarity before size." }[q.use ?? ""];

  return (
    <>
      <PageHead title="Gemstone finder" text="Four short questions. Answer as many as you like, and the list changes as you go." crumbs={[{ label: "Gemstone finder" }]} />
      <div className="wrap grid items-start gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28"><FinderForm questions={QUESTIONS} /></div>
        <div aria-live="polite">
          {!answered ? (
            <div className="cut-lg bg-ivory p-8 md:p-12"><h2 className="h3">Your matches will appear here</h2><p className="mt-2 max-w-[46ch] text-soft">Start with any question on this page. If you would rather talk it through, <Link href="/consultation" className="link">book a free consultation</Link>.</p></div>
          ) : (
            <>
              <h2 className="h3">{items.length ? `${plural(found.length, "stone")} that fit` : "No stone fits all of that"}</h2>
              <p className="mt-2 mb-8 max-w-[60ch] text-soft">{items.length ? advice : <>Try a wider budget or another colour, or <Link href="/consultation" className="link">ask us to find one for you</Link>.</>}</p>
              {q.use === "tradition" && <BeliefNote className="mb-8 border-l-2 border-champagne-600 pl-4 text-soft" />}
              <ProductGrid items={items} className="grid-cols-2 xl:grid-cols-3" />
            </>
          )}
        </div>
      </div>
    </>
  );
}

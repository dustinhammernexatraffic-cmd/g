import type { Metadata } from "next";
import { Results } from "@/components/shop/results";
import { PageHead } from "@/components/ui/bits";
import type { Query } from "@/lib/catalog";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const term = String(Array.isArray(q.q) ? q.q[0] : (q.q ?? "")).trim().slice(0, 80);
  return (
    <>
      <PageHead title={term ? `Results for “${term}”` : "Search"} crumbs={[{ label: "Search" }]}>
        <form role="search" className="mt-7 flex max-w-xl gap-2">
          <label htmlFor="q" className="sr-only">Search the store</label>
          <input id="q" name="q" type="search" defaultValue={term} placeholder="Ruby, jhumkas or GEM-1003" className="input" />
          <button className="btn btn-primary">Search</button>
        </form>
      </PageHead>
      {term && <Results scope={{ search: term }} query={q} path="/search" emptyText={`Nothing matches “${term}”. Try a stone name, a colour or a type of jewellery, or ask us to find it for you.`} />}
    </>
  );
}

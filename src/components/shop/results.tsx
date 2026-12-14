import Link from "next/link";
import { browse, SORTS, type Query } from "@/lib/catalog";
import { ProductGrid } from "../product-card";
import { Empty } from "../ui/bits";
import { CaretLeftIcon, CaretRightIcon } from "../ui/icons";
import { BrowseShell } from "./browse-shell";

export async function Results({ scope, query, path, emptyText }: { scope: Parameters<typeof browse>[0]; query: Query; path: string; emptyText?: string }) {
  const r = await browse(scope, query);
  if (!r.inScope) return <div className="wrap py-12"><Empty title="Nothing here yet" text={emptyText ?? "We have not listed any pieces in this category. Tell us what you are looking for and we will help you find it."} href="/consultation" cta="Ask us to find one" /></div>;

  const href = (page: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (k !== "page" && k !== "slug" && v) p.set(k, Array.isArray(v) ? v.join("|") : v);
    if (page > 1) p.set("page", String(page));
    return `${path}${p.size ? `?${p}` : ""}`;
  };
  const link = "cut-sm grid size-11 place-items-center border border-line hover:border-navy";
  return (
    <BrowseShell facets={r.facets} sorts={SORTS} sort={r.sort} total={r.total} activeCount={r.activeCount} priceRange={r.priceRange} caratRange={r.caratRange}>
      {r.items.length ? (
        <ProductGrid items={r.items} compare priority={4} className="grid-cols-2 sm:grid-cols-3" />
      ) : (
        <Empty title="No pieces match these filters" text="Try removing one or two, or widening the price range." href={typeof query.q === "string" ? `${path}?q=${encodeURIComponent(query.q)}` : path} cta="Clear filters" />
      )}
      {r.pages > 1 && (
        <nav aria-label="Pages" className="mt-14 flex flex-wrap justify-center gap-2">
          {r.page > 1 && <Link href={href(r.page - 1)} className={link} aria-label="Previous page"><CaretLeftIcon size={18} /></Link>}
          {Array.from({ length: r.pages }, (_, i) => i + 1).map((n) => <Link key={n} href={href(n)} aria-current={n === r.page ? "page" : undefined} className={`${link} aria-[current=page]:border-navy aria-[current=page]:bg-navy aria-[current=page]:text-white`}><span className="sr-only">Page </span>{n}</Link>)}
          {r.page < r.pages && <Link href={href(r.page + 1)} className={link} aria-label="Next page"><CaretRightIcon size={18} /></Link>}
        </nav>
      )}
    </BrowseShell>
  );
}

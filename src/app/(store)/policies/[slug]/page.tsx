import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { PageHead } from "@/components/ui/bits";
import { getPage } from "@/lib/content";
import { formatDate } from "@/lib/format";

const SLUGS = { shipping: "Shipping", returns: "Returns and refunds", privacy: "Privacy", terms: "Terms" };
type Props = { params: Promise<{ slug: string }> };

const load = async (params: Props["params"]) => {
  const { slug } = await params;
  return Object.hasOwn(SLUGS, slug) ? getPage(slug) : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  return p ? { title: p.title, description: p.intro } : {};
}

export default async function Policy({ params }: Props) {
  const p = await load(params);
  if (!p) notFound();
  return (
    <>
      <PageHead title={p.title} text={p.intro} crumbs={[{ label: p.title }]} />
      <div className="wrap grid gap-10 py-12 md:py-16 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="Policies"><ul className="flex flex-wrap gap-x-6 gap-y-1 lg:sticky lg:top-28 lg:grid">{Object.entries(SLUGS).map(([s, l]) => <li key={s}><Link href={`/policies/${s}`} aria-current={s === p.slug ? "page" : undefined} className="block py-1.5 text-soft hover:text-ink aria-[current=page]:font-medium aria-[current=page]:text-ink">{l}</Link></li>)}</ul></nav>
        <div><Markdown text={p.body} /><p className="mt-12 text-[0.95rem] text-soft">Last updated {formatDate(p.updatedAt)}</p></div>
      </div>
    </>
  );
}

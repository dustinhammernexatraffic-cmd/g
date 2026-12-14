import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Results } from "@/components/shop/results";
import { BeliefNote, PageHead } from "@/components/ui/bits";
import { COLLECTIONS, getCategoryTree, type Query } from "@/lib/catalog";

type Props = { params: Promise<{ slug?: string[] }>; searchParams: Promise<Query> };

async function resolve(slug: string[] = []) {
  const tree = await getCategoryTree();
  const [a, b, extra] = slug;
  if (extra) return null;
  if (!a) return { title: "Shop all", text: "Every stone and every piece in one place. Use the filters to narrow things down.", scope: {}, crumbs: [{ label: "Shop all" }], links: tree.map((c) => ({ label: c.name, href: `/shop/${c.slug}` })), belief: false, path: "/shop" };

  const parent = tree.find((c) => c.slug === a);
  if (parent && !b)
    return { title: parent.name, text: parent.description, scope: { categoryIds: [parent.id, ...parent.children.map((c) => c.id)] }, crumbs: [{ label: "Shop", href: "/shop" }, { label: parent.name }], links: parent.children.map((c) => ({ label: c.name, href: `/shop/${parent.slug}/${c.slug}` })), belief: parent.kind === "spiritual", path: `/shop/${parent.slug}` };
  if (parent && b) {
    const sub = parent.children.find((c) => c.slug === b);
    if (!sub) return null;
    return {
      title: sub.localName ? `${sub.name} (${sub.localName})` : sub.name, text: sub.description || `${sub.name} from our ${parent.name.toLowerCase()} range, with full details on every listing.`,
      scope: { categoryIds: [sub.id] }, crumbs: [{ label: "Shop", href: "/shop" }, { label: parent.name, href: `/shop/${parent.slug}` }, { label: sub.name }],
      links: parent.children.map((c) => ({ label: c.name, href: `/shop/${parent.slug}/${c.slug}` })), belief: parent.kind === "spiritual", path: `/shop/${parent.slug}/${sub.slug}`,
    };
  }
  const c = !b && Object.hasOwn(COLLECTIONS, a) ? COLLECTIONS[a] : null;
  if (!c) return null;
  const kind = a === "gemstones" ? "gemstone" : a === "jewellery" ? "jewellery" : null;
  return { title: c.title, text: c.text, scope: { collection: a }, crumbs: [{ label: "Shop", href: "/shop" }, { label: c.title }], links: tree.filter((t) => t.kind === kind).map((t) => ({ label: t.name, href: `/shop/${t.slug}` })), belief: Boolean(c.belief), path: `/shop/${a}` };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await resolve((await params).slug);
  return r ? { title: r.title, description: r.text, alternates: { canonical: r.path } } : {};
}

export default async function Shop({ params, searchParams }: Props) {
  const r = await resolve((await params).slug);
  if (!r) notFound();
  return (
    <>
      <PageHead title={r.title} text={r.text} crumbs={r.crumbs}>
        {r.belief && <BeliefNote className="mt-5 border-l-2 border-champagne-600 pl-4 text-soft" />}
        {r.links.length > 0 && (
          <ul aria-label="Related categories" className="no-bar -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
            {r.links.map((l) => <li key={l.href} className="shrink-0"><Link href={l.href} aria-current={l.href === r.path ? "page" : undefined} className="cut-sm flex min-h-10 items-center border border-navy/20 bg-white px-4 transition-colors hover:border-navy aria-[current=page]:border-navy aria-[current=page]:bg-navy aria-[current=page]:text-white">{l.label}</Link></li>)}
          </ul>
        )}
      </PageHead>
      <Results scope={r.scope} query={await searchParams} path={r.path} />
    </>
  );
}

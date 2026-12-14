import type { Metadata } from "next";
import Image from "@/components/photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { Crumbs, JsonLd } from "@/components/ui/bits";
import { getPost, getPosts } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { getSettings } from "@/lib/settings";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPost((await params).slug);
  return p ? { title: p.title, description: p.excerpt, openGraph: { type: "article", title: p.title, images: p.image ? [p.image] : undefined } } : {};
}

export default async function Post({ params }: Props) {
  const [p, all, s] = await Promise.all([params.then((x) => getPost(x.slug)), getPosts(), getSettings()]);
  if (!p) notFound();
  return (
    <article className="wrap pt-6 pb-16 md:pt-8 md:pb-24">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.excerpt, datePublished: p.createdAt.toISOString(), author: { "@type": "Organization", name: s.brandName } }} />
      <Crumbs items={[{ label: "Journal", href: "/blog" }, { label: p.title }]} />
      <header className="mx-auto mt-10 max-w-4xl"><h1 className="h1">{p.title}</h1><p className="mt-4 text-lg text-soft">{p.excerpt}</p><p className="mt-3 text-[0.95rem] text-soft">{p.topic}, {formatDate(p.createdAt)}</p></header>
      {p.image && <div className="cut-lg relative mx-auto mt-10 aspect-video max-w-6xl overflow-hidden"><Image src={p.image} alt="" fill priority sizes="(min-width: 1152px) 72rem, 100vw" className="object-cover" /></div>}
      <div className="mx-auto mt-12 max-w-4xl text-lg"><Markdown text={p.body} /></div>
      <aside className="mx-auto mt-16 max-w-4xl border-t border-line pt-8">
        <h2 className="h3">More from the journal</h2>
        <ul className="mt-4 grid gap-2.5 text-lg">{all.filter((x) => x.id !== p.id).slice(0, 3).map((x) => <li key={x.id}><Link href={`/blog/${x.slug}`} className="link">{x.title}</Link></li>)}</ul>
      </aside>
    </article>
  );
}

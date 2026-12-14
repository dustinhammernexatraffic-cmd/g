import type { Metadata } from "next";
import Image from "@/components/photo";
import Link from "next/link";
import { Empty, PageHead } from "@/components/ui/bits";
import { getPosts } from "@/lib/content";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Journal", description: "Plain guides to buying, wearing and looking after gemstones and jewellery." };

export default async function Blog() {
  const [lead, ...rest] = await getPosts();
  return (
    <>
      <PageHead title="Journal" text="Plain guides to buying, wearing and looking after gemstones." crumbs={[{ label: "Journal" }]} />
      <div className="wrap py-12 md:py-16">
        {!lead && <Empty title="No articles yet" text="Please come back soon." href="/shop" cta="Browse the shop" />}
        {lead && (
          <Link href={`/blog/${lead.slug}`} className="group grid items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
            <span className="cut-lg relative block aspect-16/10 overflow-hidden bg-ivory-200">{lead.image && <Image src={lead.image} alt="" fill priority sizes="(min-width: 1024px) 50rem, 100vw" className="object-cover transition duration-1000 ease-out group-hover:scale-[1.03]" />}</span>
            <span><span className="text-soft">{lead.topic}, {formatDate(lead.createdAt)}</span><span className="h2 mt-3 block group-hover:underline group-hover:decoration-champagne-600/60 group-hover:decoration-1 group-hover:underline-offset-8">{lead.title}</span><span className="mt-3 block max-w-[44ch] text-lg text-soft">{lead.excerpt}</span></span>
          </Link>
        )}
        <ul className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <li key={p.id}>
              <Link href={`/blog/${p.slug}`} className="group block">
                <span className="cut relative block aspect-4/3 overflow-hidden bg-ivory-200">{p.image && <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 28rem, 100vw" className="object-cover transition duration-1000 ease-out group-hover:scale-105" />}</span>
                <span className="mt-4 block text-[0.95rem] text-soft">{p.topic}, {formatDate(p.createdAt)}</span>
                <span className="h3 mt-1 block group-hover:underline group-hover:decoration-champagne-600/60 group-hover:decoration-1 group-hover:underline-offset-4">{p.title}</span>
                <span className="mt-2 block text-soft">{p.excerpt}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

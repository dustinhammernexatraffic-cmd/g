import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, PageHead } from "@/components/ui/bits";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import { faqs } from "@/lib/schema";

export const metadata: Metadata = { title: "Questions and answers", description: "Answers about gemstones, sizing, payment, delivery and returns." };

export default async function Faqs() {
  const rows = await db.select().from(faqs).orderBy(asc(faqs.sort));
  const topics = [...new Set(rows.map((r) => r.topic))];
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: rows.map((r) => ({ "@type": "Question", name: r.question, acceptedAnswer: { "@type": "Answer", text: r.answer } })) }} />
      <PageHead title="Questions and answers" crumbs={[{ label: "FAQs" }]} />
      <div className="wrap grid gap-10 py-12 md:py-16 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="Topics"><ul className="flex flex-wrap gap-x-6 lg:sticky lg:top-28 lg:grid">{topics.map((t) => <li key={t}><a href={`#${slugify(t)}`} className="block py-1.5 text-soft hover:text-ink">{t}</a></li>)}</ul></nav>
        <div className="grid max-w-3xl gap-14">
          {topics.map((t) => (
            <section key={t} id={slugify(t)}>
              <h2 className="h2">{t}</h2>
              <div className="mt-4">
                {rows.filter((r) => r.topic === t).map((r) => (
                  <details key={r.id} className="group border-b border-line">
                    <summary className="flex min-h-15 list-none items-center justify-between gap-6 py-3 text-lg after:text-2xl after:leading-none after:font-light after:content-['+'] group-open:after:content-['−']">{r.question}</summary>
                    <p className="max-w-[62ch] pb-6 text-soft">{r.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <p className="text-lg">Not here? <Link href="/contact" className="link">Send us your question</Link></p>
        </div>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Image from "@/components/photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { getPage } from "@/lib/content";
import { PHOTO } from "@/lib/photos";

export const metadata: Metadata = { title: "About us", description: "Who we are, how we choose stones, how our jewellery is made and what we disclose." };

export default async function About() {
  const page = await getPage("about");
  if (!page) notFound();
  const sections = page.body.split(/^(?=## )/m).map((x) => x.trim()).filter(Boolean);
  const first = sections.slice(0, 2).join("\n\n"), middle = sections.slice(2, 4).join("\n\n"), rest = sections.slice(4);
  return (
    <>
      <header className="on-dark bg-navy text-white">
        <div className="wrap grid items-end gap-10 pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:pt-20">
          <div className="pb-2 lg:pb-20">
            <h1 className="h1">{page.title}</h1>
            <p className="mt-5 max-w-[26ch] font-display text-2xl leading-snug text-mist md:text-3xl">{page.intro}</p>
          </div>
          <div className="relative aspect-5/4 overflow-hidden"><Image src={PHOTO.benchSetting} alt="A jeweller setting a stone by hand" fill priority sizes="(min-width: 1024px) 44rem, 100vw" className="object-cover" /></div>
        </div>
      </header>
      <div className="section wrap grid gap-14 lg:grid-cols-12 lg:gap-x-16 lg:gap-y-24">
        <Markdown text={first} className="lg:col-span-6 lg:col-start-1 [&>h2:first-child]:mt-0!" />
        <div className="cut-lg relative aspect-4/5 overflow-hidden lg:col-span-5 lg:col-start-8"><Image src={PHOTO.sapphireSatin} alt="Sapphire jewellery laid on blue satin" fill sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" /></div>
        <div className="cut-lg relative aspect-5/4 overflow-hidden lg:col-span-6"><Image src={PHOTO.benchSaw} alt="Metal being cut at the bench" fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" /></div>
        <Markdown text={middle} className="self-center lg:col-span-5 lg:col-start-8 [&>h2:first-child]:mt-0!" />
      </div>
      {rest.length > 0 && (
        <section className="bg-ivory">
          <div className="section wrap grid gap-x-16 gap-y-12 md:grid-cols-2 lg:grid-cols-3">{rest.map((x) => <Markdown key={x.slice(0, 40)} text={x} className="[&>h2:first-child]:mt-0!" />)}</div>
        </section>
      )}
      <div className="wrap flex flex-wrap items-center justify-between gap-6 py-14 md:py-20">
        <p className="h2 max-w-2xl">Questions about a stone? Ask before you buy.</p>
        <Link href="/consultation" className="btn btn-primary">Book a consultation</Link>
      </div>
    </>
  );
}

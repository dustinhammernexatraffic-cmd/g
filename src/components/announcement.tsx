"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "./ui/icons";

export function Announcement({ items }: { items: { title: string; href: string | null }[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const many = items.length > 1;

  useEffect(() => {
    if (!many || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 6000);
    return () => clearInterval(t);
  }, [many, paused, items.length]);

  const go = (d: number) => { setPaused(true); setI((x) => (x + d + items.length) % items.length); };
  const item = items[i % items.length];
  const btn = "grid size-9 shrink-0 place-items-center hover:bg-navy/10";
  return (
    <section aria-label="Offers and news" className="no-print bg-champagne text-navy" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)}>
      <div className="wrap flex min-h-9 items-center justify-center gap-1 text-center text-[0.95rem] leading-tight font-medium">
        {many && <button type="button" onClick={() => go(-1)} className={btn} aria-label="Previous message"><CaretLeftIcon size={14} /></button>}
        <p key={i} className="enter min-w-0 flex-1 py-1.5 sm:max-w-xl">
          {item.href ? <Link href={item.href} className="hover:underline hover:underline-offset-4">{item.title}</Link> : item.title}
        </p>
        {many && <button type="button" onClick={() => go(1)} className={btn} aria-label="Next message"><CaretRightIcon size={14} /></button>}
      </div>
    </section>
  );
}

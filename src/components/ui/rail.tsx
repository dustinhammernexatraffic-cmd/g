"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "./icons";

// A row that scrolls sideways by touch, trackpad or the two arrow buttons.
export function Rail({ label, head, children }: { label: string; head: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current!;
    const first = el.firstElementChild!, last = el.lastElementChild!;
    const io = new IntersectionObserver(
      (es) => setEnds((s) => es.reduce((a, e) => (e.target === first ? { ...a, start: e.isIntersecting } : { ...a, end: e.isIntersecting }), s)),
      { root: el, threshold: 0.9 },
    );
    io.observe(first);
    io.observe(last);
    return () => io.disconnect();
  }, []);

  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const btn = "cut-sm grid size-12 place-items-center border border-navy/30 transition hover:border-navy hover:bg-navy hover:text-white disabled:pointer-events-none disabled:opacity-35";
  return (
    <>
      <div className="wrap mb-9 flex items-end justify-between gap-6 md:mb-12">
        {head}
        <div className="hidden shrink-0 gap-2 md:flex">
          <button type="button" className={btn} onClick={() => go(-1)} disabled={ends.start} aria-label={`Back in ${label}`}><ArrowLeftIcon size={20} /></button>
          <button type="button" className={btn} onClick={() => go(1)} disabled={ends.end} aria-label={`Forward in ${label}`}><ArrowRightIcon size={20} /></button>
        </div>
      </div>
      <ul ref={ref} aria-label={label} tabIndex={0} className="no-bar flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 md:scroll-px-10 md:gap-6 md:px-10 min-[90rem]:scroll-px-[calc((100vw-86rem)/2+2.5rem)] min-[90rem]:px-[calc((100vw-86rem)/2+2.5rem)]">
        {children}
      </ul>
    </>
  );
}

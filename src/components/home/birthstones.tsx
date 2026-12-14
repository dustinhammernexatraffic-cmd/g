"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BIRTHSTONES, MONTHS } from "@/lib/constants";
import { stoneImage } from "@/lib/photos";

export function Birthstones({ month }: { month: number }) {
  const [on, setOn] = useState(month);
  const b = BIRTHSTONES[on - 1];
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
      <div className="flex flex-col">
        <h2 className="h2">Birthstones, month by month</h2>
        <div aria-live="polite" className="mt-6 lg:mt-auto">
          <p key={on} className="enter">
            <span className="text-soft">{MONTHS[on - 1]}</span>
            <span className="mt-1 block font-display text-4xl leading-tight">{b.stone}</span>
            <span className="mt-2 block max-w-[40ch] text-soft">{b.note}</span>
          </p>
        </div>
        <Link href={`/finder/birthstone?month=${on}`} className="btn btn-primary mt-6 self-start">See {MONTHS[on - 1]} pieces</Link>
      </div>
      <ul className="grid grid-cols-6 gap-2 lg:flex lg:h-[27rem] lg:gap-1.5">
        {BIRTHSTONES.map((x) => {
          const active = x.month === on;
          return (
            <li key={x.month} className={`min-w-0 transition-[flex-grow] duration-700 ease-out lg:flex lg:basis-0 ${active ? "lg:grow-[4.6]" : "lg:grow"}`}>
              <button type="button" aria-pressed={active} aria-label={`${MONTHS[x.month - 1]}: ${x.stone}`} onClick={() => setOn(x.month)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(x.month)} onFocus={() => setOn(x.month)} className="flex w-full flex-col gap-1.5 text-center">
                <span className={`cut-sm relative block aspect-square w-full overflow-hidden transition-opacity duration-500 lg:aspect-auto lg:flex-1 ${active ? "" : "max-lg:opacity-60"}`}>
                  <Image src={stoneImage(x.image, x.month % 2 ? "navy" : "ivory")} alt="" fill sizes="(min-width: 1024px) 27rem, 16vw" className="object-cover" />
                </span>
                <span className={`text-[0.95rem] leading-tight ${active ? "font-medium" : "text-soft"}`}>{MONTHS[x.month - 1].slice(0, 3)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

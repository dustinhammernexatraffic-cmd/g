"use client";

import { useState } from "react";
import { money } from "@/lib/format";

export type Bucket = { label: string; long: string; sales: number; orders: number };

// Round axis steps in rupees, written the Indian way: 50K, 2L, 1.5Cr.
const short = (paise: number) => {
  const r = paise / 100;
  const f = (n: number) => String(Math.round(n * 100) / 100);
  return r >= 1e7 ? `₹${f(r / 1e7)}Cr` : r >= 1e5 ? `₹${f(r / 1e5)}L` : r >= 1e3 ? `₹${f(r / 1e3)}K` : `₹${f(r)}`;
};
function ticks(max: number) {
  const rough = Math.max(max, 100_000) / 4, size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * size).find((x) => x >= rough)!;
  return Array.from({ length: Math.ceil(Math.max(max, 1) / step) + 1 }, (_, i) => i * step);
}

export function SalesChart({ data, title }: { data: Bucket[]; title: string }) {
  const [on, setOn] = useState<number | null>(null);
  const scale = ticks(Math.max(...data.map((d) => d.sales)));
  const top = scale.at(-1)!;
  const every = Math.ceil(data.length / 8);
  const shown = on == null ? null : data[on];

  const keys = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { e.preventDefault(); setOn((v) => Math.min(data.length - 1, Math.max(0, (v ?? (d > 0 ? -1 : data.length)) + d))); }
  };

  return (
    <figure>
      <figcaption className="h3">{title}</figcaption>
      <div className="mt-6 grid grid-cols-[3.5rem_minmax(0,1fr)]">
        <div className="relative h-64" aria-hidden>
          {scale.map((t) => <span key={t} className="absolute right-3 translate-y-1/2 text-[0.85rem] leading-none text-soft" style={{ bottom: `${(t / top) * 100}%` }}>{short(t)}</span>)}
        </div>
        <div className="relative h-64" role="group" tabIndex={0} aria-label={`${title}. Use the left and right arrow keys to read each bar.`} onKeyDown={keys} onBlur={() => setOn(null)} onPointerLeave={() => setOn(null)}>
          {scale.map((t) => <span key={t} aria-hidden className={`absolute inset-x-0 h-px ${t ? "bg-line" : "bg-navy/35"}`} style={{ bottom: `${(t / top) * 100}%` }} />)}
          <div className="absolute inset-0 flex" aria-hidden>
            {data.map((d, i) => (
              <div key={i} onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
                <div className={`w-full max-w-6 rounded-t-[4px] transition-colors duration-150 ${on === null || on === i ? "bg-emerald" : "bg-emerald/35"}`} style={{ height: `${(d.sales / top) * 100}%` }} />
              </div>
            ))}
          </div>
          {shown && (
            <div role="status" className="cut-sm pointer-events-none absolute z-10 w-44 -translate-x-1/2 -translate-y-full bg-navy px-3.5 py-2.5 text-[0.95rem] leading-snug text-white" style={{ left: `clamp(5.5rem, ${((on! + 0.5) / data.length) * 100}%, calc(100% - 5.5rem))`, bottom: "auto", top: `${Math.max(34, 100 - (shown.sales / top) * 100 - 3)}%` }}>
              <span className="block font-semibold">{money(shown.sales)}</span>
              <span className="text-mist">{shown.orders} {shown.orders === 1 ? "order" : "orders"}, {shown.long}</span>
            </div>
          )}
        </div>
        <span />
        <div className="mt-2 flex" aria-hidden>{data.map((d, i) => <span key={i} className="relative h-5 min-w-0 flex-1 text-[0.85rem] text-soft">{i % every === 0 && <span className={`absolute whitespace-nowrap ${i === 0 ? "left-0" : i > data.length - every ? "right-0" : "left-1/2 -translate-x-1/2"} ${(i / every) % 2 ? "max-sm:hidden" : ""}`}>{d.label}</span>}</span>)}</div>
      </div>
      <details className="mt-5">
        <summary className="link inline-block list-none">Show as a table</summary>
        <div className="sheet mt-3 max-h-80 overflow-y-auto"><table><thead><tr><th>Date</th><th className="text-right!">Orders</th><th className="text-right!">Sales</th></tr></thead><tbody>{data.map((d, i) => <tr key={i}><td>{d.long}</td><td className="text-right">{d.orders}</td><td className="text-right">{money(d.sales)}</td></tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}

// Ranked bars with the value at the tip.
export function RankBars({ rows }: { rows: { name: string; value: number; note?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-4">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex justify-between gap-5"><span className="min-w-0">{r.name}{r.note && <span className="text-soft">, {r.note}</span>}</span><span className="font-medium">{money(r.value)}</span></div>
          <div aria-hidden className="mt-1.5 h-2 bg-ivory-200"><div className="h-full rounded-r-[4px] bg-emerald" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

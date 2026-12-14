"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useTransition } from "react";
import { money, plural } from "@/lib/format";
import { CheckIcon, FunnelSimpleIcon, XIcon } from "../ui/icons";

export type FacetView = { key: string; label: string; values: { value: string; n: number; on: boolean }[] };
type Props = {
  facets: FacetView[]; sorts: readonly { key: string; label: string }[]; sort: string; total: number; activeCount: number;
  priceRange: number[]; caratRange: number[] | null; children: React.ReactNode;
};

// Filters live in the address bar, so a filtered page can be shared or bookmarked.
export function BrowseShell({ facets, sorts, sort, total, activeCount, priceRange, caratRange, children }: Props) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  const go = (edit: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(params);
    edit(p);
    p.delete("page");
    start(() => router.push(`${path}${p.size ? `?${p}` : ""}`, { scroll: false }));
  };
  const toggle = (key: string, value: string) =>
    go((p) => {
      const list = (p.get(key) ?? "").split("|").filter(Boolean);
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      if (next.length) p.set(key, next.join("|"));
      else p.delete(key);
    });
  const clear = () => go((p) => { for (const k of [...facets.map((f) => f.key), "min", "max", "cmin", "cmax", "stock"]) p.delete(k); });
  const range = (a: string, b: string) => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    go((p) => { for (const k of [a, b]) { const v = String(f.get(k) ?? "").trim(); if (v) p.set(k, v); else p.delete(k); } });
  };

  const chips = [
    ...facets.flatMap((f) => f.values.filter((v) => v.on).map((v) => ({ key: f.key + v.value, label: v.value, off: () => toggle(f.key, v.value) }))),
    ...(params.get("min") || params.get("max") ? [{ key: "price", label: `${params.get("min") ? money(Number(params.get("min")) * 100) : "Up"} to ${params.get("max") ? money(Number(params.get("max")) * 100) : "any price"}`, off: () => go((p) => { p.delete("min"); p.delete("max"); }) }] : []),
    ...(params.get("cmin") || params.get("cmax") ? [{ key: "carat", label: `${params.get("cmin") || 0} to ${params.get("cmax") || "any"} ct`, off: () => go((p) => { p.delete("cmin"); p.delete("cmax"); }) }] : []),
    ...(params.get("stock") === "1" ? [{ key: "stock", label: "In stock", off: () => go((p) => p.delete("stock")) }] : []),
  ];

  const group = "group border-b border-line";
  const summary = "flex min-h-13 list-none items-center justify-between font-medium after:text-xl after:leading-none after:font-light after:content-['+'] group-open:after:content-['−']";
  const rangeForm = (id: string, a: string, b: string, lo: number, hi: number, unit: string) => (
    <form key={`${params.get(a)}-${params.get(b)}`} onSubmit={range(a, b)} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 pb-4">
      <label className="text-[0.9rem] text-soft">From {unit}<input name={a} inputMode="decimal" defaultValue={params.get(a) ?? ""} placeholder={String(lo)} className="input mt-1 min-h-10 px-2.5 py-1" aria-describedby={id} /></label>
      <label className="text-[0.9rem] text-soft">To {unit}<input name={b} inputMode="decimal" defaultValue={params.get(b) ?? ""} placeholder={String(hi)} className="input mt-1 min-h-10 px-2.5 py-1" /></label>
      <button className="cut-sm grid size-10 place-items-center bg-navy text-white" aria-label={`Apply ${id}`}><CheckIcon size={18} /></button>
    </form>
  );

  const filters = (
    <div>
      <details open className={group}><summary className={summary}>Price</summary>{rangeForm("price filter", "min", "max", priceRange[0], priceRange[1], "₹")}</details>
      {facets.map((f, i) => (
        <details key={f.key} open={i < 2 || f.values.some((v) => v.on)} className={group}>
          <summary className={summary}>{f.label}</summary>
          <ul className="max-h-72 overflow-y-auto pb-4">
            {f.values.map((v) => (
              <li key={v.value}>
                <label className={`flex min-h-9 items-center gap-2.5 ${v.n || v.on ? "" : "text-soft/60"}`}>
                  <input type="checkbox" checked={v.on} disabled={!v.n && !v.on} onChange={() => toggle(f.key, v.value)} className="check mt-0!" />
                  <span className="flex-1 leading-snug">{v.value}</span>
                  <span className="text-[0.9rem] text-soft">{v.n}</span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      ))}
      {caratRange && <details open={Boolean(params.get("cmin") || params.get("cmax"))} className={group}><summary className={summary}>Carat weight</summary>{rangeForm("carat filter", "cmin", "cmax", caratRange[0], caratRange[1], "ct")}</details>}
      <label className="flex min-h-13 items-center gap-2.5 font-medium"><input type="checkbox" className="check mt-0!" checked={params.get("stock") === "1"} onChange={(e) => go((p) => (e.target.checked ? p.set("stock", "1") : p.delete("stock")))} /> In stock only</label>
    </div>
  );

  return (
    <div className="wrap grid items-start gap-x-12 py-8 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:py-12">
      <aside aria-label="Filters" className="max-lg:hidden">{filters}</aside>
      <div>
        <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <p aria-live="polite" className="mr-auto text-soft">{pending ? "Updating" : plural(total, "piece")}</p>
          <button type="button" onClick={() => dialog.current?.showModal()} className="btn btn-line btn-sm lg:hidden"><FunnelSimpleIcon size={18} /> Filter{activeCount > 0 && ` (${activeCount})`}</button>
          <label className="flex items-center gap-2.5 max-sm:w-full"><span className="whitespace-nowrap">Sort by</span>
            <select value={sort} onChange={(e) => go((p) => p.set("sort", e.target.value))} className="input min-h-10 w-auto min-w-52 flex-1 py-1.5">{sorts.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
          </label>
        </div>
        {chips.length > 0 && (
          <ul className="mb-7 flex flex-wrap items-center gap-2">
            {chips.map((c) => <li key={c.key}><button type="button" onClick={c.off} className="cut-sm inline-flex min-h-9 items-center gap-2 bg-ivory px-3 text-[0.95rem] hover:bg-ivory-200">{c.label} <XIcon size={14} aria-label="Remove filter" /></button></li>)}
            <li><button type="button" onClick={clear} className="link ml-2 min-h-9">Clear all</button></li>
          </ul>
        )}
        <div className={`transition-opacity duration-300 ${pending ? "opacity-50" : ""}`}>{children}</div>
      </div>
      <dialog ref={dialog} aria-label="Filters" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }} className="mr-0 h-dvh w-[min(24rem,92vw)] bg-white open:[animation:enter_.3s_var(--ease-out)]">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5"><h2 className="font-display text-2xl">Filter</h2><button type="button" onClick={() => dialog.current?.close()} className="grid size-11 place-items-center" aria-label="Close filters"><XIcon size={22} /></button></div>
          <div className="flex-1 overflow-y-auto px-5">{filters}</div>
          <div className="grid grid-cols-2 gap-3 border-t border-line p-4"><button type="button" onClick={clear} className="btn btn-line">Clear</button><button type="button" onClick={() => dialog.current?.close()} className="btn btn-primary">Show {total}</button></div>
        </div>
      </dialog>
    </div>
  );
}

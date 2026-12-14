"use client";

import { useState } from "react";
import type { ProductOption } from "@/lib/schema";
import { TrashIcon } from "../ui/icons";

type Row = { key: number; name: string; values: { key: number; label: string; delta: string }[] };
let n = 0;
const value = (label = "", delta = "") => ({ key: ++n, label, delta });
const PRESETS: [string, string[]][] = [["Ring size", ["10", "12", "14", "16", "18", "20"]], ["Metal", ["18K yellow gold", "18K white gold", "18K rose gold"]], ["Chain length", ["16 inch", "18 inch", "20 inch"]]];

// Choices the customer makes, such as ring size. Each value can add to the price.
export function OptionsEditor({ start }: { start: ProductOption[] }) {
  const [rows, setRows] = useState<Row[]>(() => start.map((o) => ({ key: ++n, name: o.name, values: o.values.map((v) => value(v.label, v.delta ? String(v.delta / 100) : "")) })));
  const set = (key: number, change: (r: Row) => Row) => setRows(rows.map((r) => (r.key === key ? change(r) : r)));
  const data = rows.map((r) => ({ name: r.name.trim(), values: r.values.filter((v) => v.label.trim()).map((v) => ({ label: v.label.trim(), ...(Number(v.delta) ? { delta: Math.round(Number(v.delta) * 100) } : {}) })) }));
  const icon = "grid size-11 shrink-0 place-items-center text-soft hover:text-danger";
  return (
    <div className="grid gap-5">
      <input type="hidden" name="options" value={JSON.stringify(data)} />
      {rows.map((r) => (
        <fieldset key={r.key} className="cut border border-line bg-ivory p-4">
          <legend className="sr-only">Choice {r.name}</legend>
          <div className="flex items-end gap-2"><label className="field flex-1"><span className="label">Choice name</span><input value={r.name} onChange={(e) => set(r.key, (x) => ({ ...x, name: e.target.value }))} className="input" /></label><button type="button" aria-label={`Remove the choice ${r.name}`} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className={icon}><TrashIcon size={20} /></button></div>
          <div className="mt-4 grid grid-cols-[1fr_8.5rem_2.75rem] gap-2"><span className="label">Value</span><span className="label">Adds ₹ to price</span><span />
            {r.values.map((v) => (
              <div key={v.key} className="contents">
                <input aria-label="Value" value={v.label} onChange={(e) => set(r.key, (x) => ({ ...x, values: x.values.map((y) => (y.key === v.key ? { ...y, label: e.target.value } : y)) }))} className="input" />
                <input aria-label={`Extra price for ${v.label}`} inputMode="decimal" value={v.delta} placeholder="0" onChange={(e) => set(r.key, (x) => ({ ...x, values: x.values.map((y) => (y.key === v.key ? { ...y, delta: e.target.value.replace(/[^\d.-]/g, "") } : y)) }))} className="input" />
                <button type="button" aria-label={`Remove ${v.label}`} onClick={() => set(r.key, (x) => ({ ...x, values: x.values.filter((y) => y.key !== v.key) }))} className={icon}><TrashIcon size={18} /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => set(r.key, (x) => ({ ...x, values: [...x.values, value()] }))} className="link mt-3">Add a value</button>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        {PRESETS.filter(([p]) => !rows.some((r) => r.name === p)).map(([p, v]) => <button key={p} type="button" onClick={() => setRows([...rows, { key: ++n, name: p, values: v.map((x) => value(x)) }])} className="btn btn-line btn-sm">Add {p.toLowerCase()}</button>)}
        <button type="button" onClick={() => setRows([...rows, { key: ++n, name: "", values: [value()] }])} className="btn btn-line btn-sm">Add another choice</button>
      </div>
    </div>
  );
}

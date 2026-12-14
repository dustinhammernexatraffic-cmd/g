"use client";

import { useActionState, useEffect, useState } from "react";
import type { FormState } from "@/lib/form";
import { submitWith } from "../ui/form";
import { toast } from "../ui/toast";

export function QuickEdit({ action, id, price, stock, name }: { action: (s: FormState, f: FormData) => Promise<FormState>; id: number; price: number; stock: number; name: string }) {
  const [state, run, pending] = useActionState(action, {});
  const [v, setV] = useState({ price: String(price), stock: String(stock) });
  const changed = v.price !== String(price) || v.stock !== String(stock);
  useEffect(() => { if (state.message) toast(state.ok ? `${name} saved` : state.message, { bad: !state.ok }); }, [state, name]);
  return (
    <form action={run} onSubmit={submitWith(run)} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="price" inputMode="decimal" aria-label={`Price of ${name}`} value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} className="input min-h-10 w-28! py-1.5 text-right" />
      <input name="stock" inputMode="numeric" aria-label={`Stock of ${name}`} value={v.stock} onChange={(e) => setV({ ...v, stock: e.target.value })} className="input min-h-10 w-16! py-1.5 text-right" />
      <button type="submit" disabled={pending || !changed} className={`btn btn-primary btn-sm ${changed ? "" : "invisible"}`}>Save</button>
    </form>
  );
}

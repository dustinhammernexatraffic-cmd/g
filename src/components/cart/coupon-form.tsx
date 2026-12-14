"use client";

import { useActionState, useTransition } from "react";
import { applyCoupon, removeCoupon } from "@/app/actions/cart";
import { TagIcon, XIcon } from "../ui/icons";

export function CouponForm({ applied, problem }: { applied: string | null; problem: string | null }) {
  const [state, run, pending] = useActionState(applyCoupon, {});
  const [removing, start] = useTransition();
  if (applied)
    return (
      <p className="cut-sm flex items-center gap-2.5 bg-emerald-50 py-1.5 pr-1.5 pl-3.5 text-emerald-700">
        <TagIcon size={18} /> <span className="flex-1"><strong>{applied}</strong> applied</span>
        <button type="button" disabled={removing} onClick={() => start(() => removeCoupon())} aria-label={`Remove code ${applied}`} className="grid size-9 place-items-center"><XIcon size={16} /></button>
      </p>
    );
  const message = state.ok ? null : (state.message ?? problem);
  return (
    <form action={run}>
      <label htmlFor="coupon" className="label">Discount code</label>
      <div className="mt-1.5 flex gap-2">
        <input id="coupon" name="code" defaultValue={state.values?.code} autoComplete="off" autoCapitalize="characters" className="input min-h-11 bg-white uppercase" aria-describedby={message ? "coupon-m" : undefined} aria-invalid={message ? true : undefined} />
        <button disabled={pending} className="btn btn-line min-h-11 px-5">Apply</button>
      </div>
      {message && <p id="coupon-m" role="alert" className="error mt-1.5">{message}</p>}
    </form>
  );
}

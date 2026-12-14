import { money } from "@/lib/format";
import type { Quote } from "@/lib/pricing";

export function Totals({ q, shippingNote }: { q: Quote; shippingNote?: string }) {
  const row = "flex justify-between gap-6";
  return (
    <dl className="grid gap-2.5">
      <div className={row}><dt className="text-soft">Subtotal</dt><dd>{money(q.subtotal)}</dd></div>
      {q.discount > 0 && <div className={`${row} text-emerald`}><dt>Discount{q.couponCode && ` (${q.couponCode})`}</dt><dd>−{money(q.discount)}</dd></div>}
      <div className={row}><dt className="text-soft">Insured shipping{shippingNote && <span className="block text-[0.9rem]">{shippingNote}</span>}</dt><dd>{q.shipping ? money(q.shipping) : "Free"}</dd></div>
      {q.codFee > 0 && <div className={row}><dt className="text-soft">Cash on delivery fee</dt><dd>{money(q.codFee)}</dd></div>}
      <div className={`${row} mt-2 items-baseline border-t border-navy/20 pt-4 text-xl font-semibold`}><dt>Total</dt><dd>{money(q.total)}</dd></div>
      <div className={`${row} text-[0.95rem] text-soft`}><dt>GST included in the total</dt><dd>{money(q.tax)}</dd></div>
    </dl>
  );
}

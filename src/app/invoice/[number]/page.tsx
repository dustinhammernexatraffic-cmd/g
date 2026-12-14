import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { variantText } from "@/components/cart/variant-text";
import { PrintButton } from "@/components/print-button";
import { Mark } from "@/components/ui/bits";
import { formatDate, label, money2 } from "@/lib/format";
import { openOrder } from "@/lib/order-access";
import { gstWithin } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { rupeesInWords } from "@/lib/words";

export const metadata: Metadata = { title: "Tax invoice", robots: { index: false }, referrer: "no-referrer" };

export default async function Invoice({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ key?: string }> }) {
  const [{ number }, { key }] = await Promise.all([params, searchParams]);
  const [found, s] = await Promise.all([openOrder(number, key), getSettings()]);
  if (!found?.order.invoiceNumber) notFound();
  const { order: o, items } = found;
  const a = o.address;
  const local = a.state === s.storeState; // same state: CGST and SGST. Other states: IGST.

  const rows = items.map((i) => {
    const gross = i.unitPrice * i.quantity - i.discount;
    const tax = gstWithin(gross, i.gstRate);
    return { key: `i${i.id}`, name: i.name, detail: [i.sku, variantText(i.variant)].filter(Boolean).join(", "), hsn: i.hsn, qty: i.quantity, rate: i.gstRate, gross, tax, discount: i.discount };
  });
  const extra = o.shipping + o.codFee;
  if (extra) {
    const rate = Math.max(0, ...items.map((i) => i.gstRate));
    rows.push({ key: "x", name: o.codFee ? (o.shipping ? "Shipping and cash on delivery fee" : "Cash on delivery fee") : "Insured shipping", detail: "", hsn: "9968", qty: 1, rate, gross: extra, tax: gstWithin(extra, rate), discount: 0 });
  }
  const tax = rows.reduce((n, r) => n + r.tax, 0);
  const half = (n: number) => Math.round(n / 2);
  const th = "border-b border-navy/40 px-2 py-2 text-left font-semibold", td = "border-b border-line px-2 py-2.5 align-top";

  return (
    <main className="min-h-dvh bg-ivory py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-5 flex max-w-4xl justify-end px-5"><PrintButton /></div>
      <article className="mx-auto max-w-4xl bg-white p-6 text-[0.95rem] md:p-12 print:max-w-none print:p-0">
        <header className="flex flex-wrap justify-between gap-8">
          <div>
            <p className="flex items-center gap-3 font-display text-3xl"><Mark className="size-9 text-champagne-600" /> {s.brandName}</p>
            <p className="mt-3 whitespace-pre-line text-soft">{[s.legalName, s.address || `Add your address in Admin, Settings`, s.storeState, s.email, s.phone].filter(Boolean).join("\n")}</p>
            <p className="mt-1">GSTIN: {s.gstin || "not added yet"}</p>
          </div>
          <div className="sm:text-right">
            <h1 className="h3">Tax invoice</h1>
            <dl className="mt-3 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-left">
              {[["Invoice number", o.invoiceNumber], ["Invoice date", formatDate(o.invoicedAt ?? o.createdAt)], ["Order number", o.number], ["Order date", formatDate(o.createdAt)], ["Payment", `${label(o.paymentMethod)}, ${label(o.paymentStatus).toLowerCase()}`], ["Place of supply", a.state]].map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </div>
        </header>
        {o.status === "cancelled" && <p className="mt-6 border border-danger px-4 py-2 font-medium text-danger">This order was cancelled.</p>}
        <section className="mt-8 border-t border-line pt-5">
          <h2 className="font-semibold">Billed and shipped to</h2>
          <p className="mt-1">{o.businessName && <>{o.businessName}<br /></>}{a.name}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}{o.gstin && <><br />GSTIN: {o.gstin}</>}</p>
        </section>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse print:min-w-0">
            <thead><tr><th className={th}>Item</th><th className={th}>HSN/SAC</th><th className={`${th} text-right`}>Qty</th><th className={`${th} text-right`}>Taxable value</th>{local ? <><th className={`${th} text-right`}>CGST</th><th className={`${th} text-right`}>SGST</th></> : <th className={`${th} text-right`}>IGST</th>}<th className={`${th} text-right`}>Total</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className={td}>{r.name}{r.detail && <span className="block text-soft">{r.detail}</span>}{r.discount > 0 && <span className="block text-soft">After discount of {money2(r.discount)}</span>}</td>
                  <td className={td}>{r.hsn}</td>
                  <td className={`${td} text-right`}>{r.qty}</td>
                  <td className={`${td} text-right`}>{money2(r.gross - r.tax)}</td>
                  {local ? <><td className={`${td} text-right`}>{money2(half(r.tax))}<span className="block text-soft">{r.rate / 2}%</span></td><td className={`${td} text-right`}>{money2(r.tax - half(r.tax))}<span className="block text-soft">{r.rate / 2}%</span></td></> : <td className={`${td} text-right`}>{money2(r.tax)}<span className="block text-soft">{r.rate}%</span></td>}
                  <td className={`${td} text-right`}>{money2(r.gross)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex flex-wrap justify-between gap-8">
          <p className="max-w-xs"><span className="text-soft">Amount in words</span><br />{rupeesInWords(o.total)}</p>
          <dl className="grid min-w-64 gap-1.5">
            {[["Taxable value", o.total - tax], ["GST", tax]].map(([k, v]) => <div key={k} className="flex justify-between gap-8"><dt className="text-soft">{k}</dt><dd>{money2(Number(v))}</dd></div>)}
            <div className="mt-1 flex justify-between gap-8 border-t border-navy/40 pt-2 text-lg font-semibold"><dt>Total</dt><dd>{money2(o.total)}</dd></div>
          </dl>
        </div>
        <footer className="mt-10 border-t border-line pt-5 text-soft">
          <p>Tax is not payable on reverse charge. This is a computer-generated invoice.</p>
          {(!s.gstin || o.isSample || o.paymentMethod === "test") && <p className="mt-1 font-medium text-danger">Test copy. Not a valid tax invoice{!s.gstin && " until the store GSTIN is added"}.</p>}
        </footer>
      </article>
    </main>
  );
}

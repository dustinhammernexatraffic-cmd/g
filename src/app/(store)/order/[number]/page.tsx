import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cancelMyOrder, requestReturn } from "@/app/actions/account";
import { variantText } from "@/components/cart/variant-text";
import { PageHead } from "@/components/ui/bits";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { CheckCircleIcon, CheckIcon, FileTextIcon } from "@/components/ui/icons";
import { emailConfigured } from "@/lib/email";
import { formatDate, formatDateTime, label, money, pieceName } from "@/lib/format";
import { openOrder } from "@/lib/order-access";
import type { OrderStatus } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };
const STEPS: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered"];

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ key?: string; placed?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ number }, q] = await Promise.all([params, searchParams]);
  const [found, s] = await Promise.all([openOrder(number, q.key), getSettings()]);
  if (!found)
    return (
      <PageHead title="We cannot show this order" text="Use the link in your confirmation email, or look the order up with your email address." crumbs={[{ label: "Order" }]}>
        <p className="mt-7 flex flex-wrap gap-3"><Link href="/track-order" className="btn btn-primary">Look up an order</Link><Link href={`/login?next=/order/${encodeURIComponent(number)}`} className="btn btn-line">Sign in</Link></p>
      </PageHead>
    );
  const { order: o, items, events, returns } = found;
  const key = q.key ?? "";
  const at = STEPS.indexOf(o.status);
  const returnOpen = o.status === "delivered" && o.deliveredAt && Date.now() - o.deliveredAt.getTime() < s.returnDays * 86_400_000;
  const taken = new Set(returns.filter((r) => r.status !== "rejected").flatMap((r) => r.items.map((i) => i.orderItemId)));
  const returnable = returnOpen ? items.filter((i) => !taken.has(i.id)) : [];
  const a = o.address;
  const hidden = <><input type="hidden" name="number" value={o.number} /><input type="hidden" name="key" value={key} /></>;

  return (
    <>
      <PageHead title={q.placed ? `Thank you, ${a.name.split(" ")[0]}` : `Order ${o.number}`} text={q.placed ? undefined : `Placed on ${formatDateTime(o.createdAt)}`} crumbs={[{ label: "Track order", href: "/track-order" }, { label: o.number }]}>
        {q.placed && <p className="mt-4 flex max-w-2xl items-start gap-2.5 text-lg"><CheckCircleIcon size={26} className="mt-0.5 shrink-0 text-emerald" /> <span>We have your order <strong>{o.number}</strong>. {emailConfigured() ? `The details are on their way to ${o.email}.` : "Save this page to follow it, or look it up later with your email address."}</span></p>}
        {o.status === "pending_payment" && <p className="mt-6"><Link href={`/checkout/pay/${o.accessToken}`} className="btn btn-primary">Complete your payment</Link></p>}
      </PageHead>
      <div className="wrap grid items-start gap-12 py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-20">
        <div className="grid gap-14">
          <section>
            <h2 className="h3">{o.status === "cancelled" ? "This order was cancelled" : o.status === "pending_payment" ? "Waiting for payment" : label(o.status)}</h2>
            {at >= 0 && (
              <ol className="mt-6 grid gap-y-3 sm:grid-cols-6">
                {STEPS.map((x, i) => (
                  <li key={x} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-3 sm:block ${i <= at ? "" : "text-soft"}`}>
                    <span className="flex items-center">
                      <span className={`cut-sm grid size-8 shrink-0 place-items-center border ${i <= at ? "border-emerald bg-emerald text-white" : "border-navy/25"}`}>{i <= at && <CheckIcon size={16} weight="bold" />}</span>
                      {i < STEPS.length - 1 && <span aria-hidden className={`hidden h-px flex-1 sm:block ${i < at ? "bg-emerald" : "bg-navy/20"}`} />}
                    </span>
                    <span className={`block pr-2 leading-tight sm:mt-2 ${i === at ? "font-semibold" : ""}`}>{label(x)}</span>
                  </li>
                ))}
              </ol>
            )}
            {o.trackingNumber && <p className="cut mt-7 bg-ivory px-5 py-4">{o.courier || "Courier"}, tracking number <strong>{o.trackingNumber}</strong>{o.trackingUrl && /^https?:\/\//.test(o.trackingUrl) && <>. <a href={o.trackingUrl} target="_blank" rel="noopener" className="link">Follow the parcel</a></>}</p>}
            <ul className="mt-7 grid gap-3">{[...events].reverse().map((e) => <li key={e.id} className="grid gap-x-6 sm:grid-cols-[12rem_1fr]"><span className="text-soft">{formatDateTime(e.createdAt)}</span><span>{e.message}</span></li>)}</ul>
          </section>

          <section>
            <h2 className="h3">Pieces</h2>
            <ul className="mt-3 divide-y divide-line">
              {items.map((i) => (
                <li key={i.id} className="grid grid-cols-[5rem_1fr_auto] gap-5 py-4">
                  <span className="cut-sm relative aspect-square overflow-hidden bg-ivory-200">{i.image && <Image src={i.image} alt="" fill sizes="5rem" className="object-cover" />}</span>
                  <span><span className="font-medium">{pieceName(i.name)}</span><span className="block text-soft">{[variantText(i.variant), `Quantity ${i.quantity}`].filter(Boolean).join(", ")}</span></span>
                  <span>{money(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </section>

          {returns.length > 0 && (
            <section>
              <h2 className="h3">Returns</h2>
              <ul className="mt-4 grid gap-3">{returns.map((r) => <li key={r.id} className="cut bg-ivory px-5 py-4"><strong>{label(r.status)}</strong>: {items.filter((i) => r.items.some((x) => x.orderItemId === i.id)).map((i) => i.name).join(", ")}<span className="block text-soft">Requested on {formatDate(r.createdAt)}. Refund {money(r.refundAmount)}.{r.adminNote && ` ${r.adminNote}`}</span></li>)}</ul>
            </section>
          )}

          {returnable.length > 0 && (
            <details className="group border-t border-line pt-6">
              <summary className="btn btn-line list-none">Request a return</summary>
              <ActionForm action={requestReturn} className="mt-7 grid max-w-2xl gap-5">
                {hidden}
                <fieldset className="grid gap-2"><legend className="label mb-1.5">Which pieces?</legend>{returnable.map((i) => <label key={i.id} className="flex items-center gap-2.5"><input type="checkbox" name="item" value={i.id} defaultChecked={returnable.length === 1} className="check mt-0!" /> {i.name}</label>)}</fieldset>
                <Field name="reason" label="Reason" options={["It does not fit", "It looks different from the picture", "It arrived damaged", "I received the wrong piece", "I changed my mind"]} />
                <Field name="details" label="Details" as="textarea" optional hint="If it is damaged, tell us what you see. We may ask for photos." />
                <Submit className="btn btn-primary justify-self-start" busy="Sending">Send return request</Submit>
              </ActionForm>
            </details>
          )}
          {["pending_payment", "placed", "confirmed"].includes(o.status) && (
            <ActionForm action={cancelMyOrder} className="grid gap-4 border-t border-line pt-6">{hidden}<p className="text-soft">You can cancel until the order is packed.</p><Submit className="btn btn-danger justify-self-start" confirm="Cancel this order? This cannot be undone.">Cancel this order</Submit></ActionForm>
          )}
        </div>

        <aside className="cut-lg grid gap-7 bg-ivory p-6 md:p-8">
          <dl className="grid gap-2">
            {([["Subtotal", money(o.subtotal)], o.discount ? [`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`, `−${money(o.discount)}`] : null, ["Insured shipping", o.shipping ? money(o.shipping) : "Free"], o.codFee ? ["Cash on delivery fee", money(o.codFee)] : null] as ([string, string] | null)[]).map((r) => r && <div key={r[0]} className="flex justify-between gap-5"><dt className="text-soft">{r[0]}</dt><dd>{r[1]}</dd></div>)}
            <div className="mt-1 flex justify-between gap-5 border-t border-navy/20 pt-3 text-lg font-semibold"><dt>Total, with GST</dt><dd>{money(o.total)}</dd></div>
          </dl>
          <div><h2 className="font-medium">Payment</h2><p className="text-soft">{label(o.paymentMethod)}, {label(o.paymentStatus).toLowerCase()}</p></div>
          <div><h2 className="font-medium">Delivery address</h2><p className="text-soft">{a.name}<br />{a.line1}{a.line2 && <>, {a.line2}</>}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p></div>
          {o.giftNote && <div><h2 className="font-medium">Gift note</h2><p className="text-soft">{o.giftNote}</p></div>}
          {o.invoiceNumber ? <Link href={`/invoice/${o.number}${key ? `?key=${key}` : ""}`} target="_blank" className="btn btn-line"><FileTextIcon size={18} /> GST invoice</Link> : o.status !== "cancelled" && <p className="text-[0.95rem] text-soft">Your GST invoice will be here once we confirm the order.</p>}
          <p className="text-[0.95rem]"><Link href="/contact" className="link">Need help with this order?</Link></p>
        </aside>
      </div>
    </>
  );
}

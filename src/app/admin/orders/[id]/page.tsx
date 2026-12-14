import { asc, desc, eq } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addOrderNote, refundOrder, setOrderStatus } from "@/app/admin/actions";
import { Head, Status } from "@/components/admin/ui";
import { variantText } from "@/components/cart/variant-text";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, label, money } from "@/lib/format";
import { getOrderItems } from "@/lib/orders";
import { ORDER_STATUSES, orderEvents, orders, returns } from "@/lib/schema";

export const metadata = { title: "Order" };

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id) || 0;
  const [o] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!o) notFound();
  const [items, events, back] = await Promise.all([getOrderItems(id), db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.createdAt), desc(orderEvents.id)), db.select().from(returns).where(eq(returns.orderId, id)).orderBy(asc(returns.id))]);
  const a = o.address;
  const at = ORDER_STATUSES.indexOf(o.status);
  const next = o.status === "placed" ? "confirmed" : ORDER_STATUSES[Math.min(at + 1, 6)];
  const open = !["cancelled", "pending_payment"].includes(o.status);
  const choices = ORDER_STATUSES.filter((s) => s !== "pending_payment" && (s !== "cancelled" || o.status !== "delivered")).map((s) => ({ value: s, label: label(s) }));
  const owed = o.status === "cancelled" && ["paid", "part_refunded"].includes(o.paymentStatus);
  const row = (k: string, v: string, strong = false) => <div key={k} className={`flex justify-between gap-6 ${strong ? "border-t border-line pt-2 font-semibold" : ""}`}><dt className={strong ? "" : "text-soft"}>{k}</dt><dd>{v}</dd></div>;

  return (
    <>
      <p className="mb-3"><Link href="/admin/orders" className="link">All orders</Link></p>
      <Head title={`Order ${o.number}`} text={`Placed ${formatDateTime(o.createdAt)}${o.isSample ? ". This is a sample order." : ""}`}>
        <Status value={o.status} /><Status value={o.paymentStatus} />
        {o.invoiceNumber && <Link href={`/invoice/${o.number}`} target="_blank" className="btn btn-line min-h-11">Invoice</Link>}
        <Link href={`/order/${o.number}`} target="_blank" className="btn btn-line min-h-11">Customer view</Link>
      </Head>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="grid min-w-0 gap-6">
          <section className="sheet"><table><thead><tr><th>Piece</th><th className="text-right! max-sm:hidden">Price</th><th className="text-right!">Qty</th><th className="text-right!">Total</th></tr></thead><tbody>
            {items.map((i) => <tr key={i.id}><td><span className="flex items-center gap-3.5"><span className="cut-sm relative size-14 shrink-0 overflow-hidden bg-ivory-200">{i.image && <Image src={i.image} alt="" fill sizes="3.5rem" className="object-cover" />}</span><span>{i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-medium hover:underline">{i.name}</Link> : i.name}<span className="block text-soft">{[i.sku, variantText(i.variant)].filter(Boolean).join(", ")}</span></span></span></td><td className="text-right max-sm:hidden">{money(i.unitPrice)}</td><td className="text-right">{i.quantity}</td><td className="text-right">{money(i.unitPrice * i.quantity)}</td></tr>)}
          </tbody></table></section>
          <section className="panel grid gap-8 sm:grid-cols-2">
            <div><h2 className="font-medium">Deliver to</h2><p className="mt-1 text-soft">{a.name}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}</p><p className="mt-3"><a href={`mailto:${o.email}`} className="link">{o.email}</a><br /><a href={`tel:+91${o.phone}`} className="link">{o.phone}</a></p>{o.gstin && <p className="mt-3 text-soft">{o.businessName}<br />GSTIN {o.gstin}</p>}</div>
            <dl className="grid content-start gap-2">{row("Subtotal", money(o.subtotal))}{o.discount > 0 && row(`Discount ${o.couponCode ?? ""}`, `−${money(o.discount)}`)}{row("Shipping", money(o.shipping))}{o.codFee > 0 && row("COD fee", money(o.codFee))}{row("Total, with GST", money(o.total), true)}{row("GST inside", money(o.tax))}{row("Paid with", label(o.paymentMethod))}{o.gatewayPaymentId && row("Payment ID", o.gatewayPaymentId)}</dl>
            {(o.giftNote || o.note) && <div className="sm:col-span-2">{o.giftNote && <p><span className="font-medium">Gift note:</span> {o.giftNote}</p>}{o.note && <p><span className="font-medium">Message from the customer:</span> {o.note}</p>}</div>}
            {o.total > 20_000_000 && <p className="cut-sm bg-champagne-50 px-4 py-3 sm:col-span-2">This order is above ₹2 lakh. Collect the buyer&apos;s PAN before you ship.</p>}
          </section>
          <section className="panel"><h2 className="h3">History</h2><ul className="mt-4 grid gap-3">{events.map((e) => <li key={e.id} className="grid gap-x-6 sm:grid-cols-[11.5rem_1fr]"><span className="text-soft">{formatDateTime(e.createdAt)}</span><span>{e.message}{!e.isPublic && <span className="text-soft"> (team only)</span>}</span></li>)}</ul></section>
        </div>
        <div className="grid gap-6">
          {owed && <section className="cut bg-champagne-50 p-5 md:p-7"><h2 className="h3">Refund due</h2><p className="mt-2">This order was paid and then cancelled. {o.paymentMethod === "razorpay" ? "The refund goes back through Razorpay." : o.paymentMethod === "cod" ? "Send the money by UPI or bank transfer first, then record it here." : "This was a test payment, so no money moves."}</p><ActionForm action={refundOrder} className="mt-4 grid gap-4"><input type="hidden" name="id" value={o.id} /><Submit confirm="Refund this order? This cannot be undone." busy="Refunding">{o.paymentMethod === "razorpay" ? "Refund the payment" : "Record the refund"}</Submit></ActionForm></section>}
          {open && (
            <section className="panel"><h2 className="h3 mb-4">Update status</h2>
              <ActionForm action={setOrderStatus} className="grid gap-4"><input type="hidden" name="id" value={o.id} />
                <Field name="status" label="New status" options={choices} defaultValue={next} />
                <Field name="courier" label="Courier" optional defaultValue={o.courier} />
                <Field name="trackingNumber" label="Tracking number" optional defaultValue={o.trackingNumber} />
                <Field name="trackingUrl" label="Tracking link" optional defaultValue={o.trackingUrl} placeholder="https://" />
                <Field name="message" label="Message to the customer" as="textarea" size={3} optional hint="Leave empty to use the standard message." />
                <Submit busy="Saving">Save and email the customer</Submit>
              </ActionForm>
            </section>
          )}
          {o.status === "pending_payment" && <p className="panel text-soft">Waiting for the customer to pay. The order closes by itself after 45 minutes and the stock goes back on sale.</p>}
          {back.length > 0 && <section className="panel"><h2 className="h3">Returns</h2><ul className="mt-3 grid gap-2">{back.map((r) => <li key={r.id} className="flex items-center justify-between gap-4"><span>{r.reason}</span><Status value={r.status} /></li>)}</ul><Link href="/admin/returns" className="link mt-4 inline-block">Open returns</Link></section>}
          <section className="panel"><h2 className="h3 mb-4">Team note</h2><ActionForm action={addOrderNote} reset className="grid gap-4"><input type="hidden" name="id" value={o.id} /><Field name="note" label="Note" as="textarea" size={3} hint="Customers never see this." /><Submit className="btn btn-line" busy="Saving">Add note</Submit></ActionForm></section>
        </div>
      </div>
    </>
  );
}

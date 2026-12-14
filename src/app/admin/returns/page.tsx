import { desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { updateReturn } from "@/app/admin/actions";
import { Check, Head, Nothing, Status } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, label, money } from "@/lib/format";
import { orderItems, orders, RETURN_STATUSES, returns } from "@/lib/schema";

export const metadata = { title: "Returns" };

export default async function Returns() {
  await requireAdmin();
  const list = await db.select({ r: returns, o: orders }).from(returns).innerJoin(orders, eq(orders.id, returns.orderId)).orderBy(desc(returns.id));
  const ids = list.flatMap((x) => x.r.items.map((i) => i.orderItemId));
  const items = ids.length ? await db.select().from(orderItems).where(inArray(orderItems.id, ids)) : [];
  return (
    <>
      <Head title="Returns" text="Approve the request, collect the piece, check it, then refund. The customer gets an email at each step." />
      {!list.length && <Nothing>No returns yet. Customers ask for one from their order page.</Nothing>}
      <ul className="grid gap-5">
        {list.map(({ r, o }) => {
          const closed = r.status === "refunded" || r.status === "rejected";
          return (
            <li key={r.id} className="panel grid gap-7 lg:grid-cols-[minmax(0,1fr)_24rem]">
              <div>
                <p className="flex flex-wrap items-center gap-3"><Link href={`/admin/orders/${o.id}`} className="link font-medium">{o.number}</Link><Status value={r.status} /><span className="text-soft">{formatDate(r.createdAt)}</span></p>
                <ul className="mt-4">{r.items.map((x) => { const i = items.find((y) => y.id === x.orderItemId); return <li key={x.orderItemId}>{i?.name} <span className="text-soft">{i?.sku}, quantity {x.quantity}</span></li>; })}</ul>
                <p className="mt-4"><span className="font-medium">{r.reason}.</span> {r.details}</p>
                <p className="mt-4 text-soft">{o.address.name}, {o.email}, {o.phone}<br />Paid with {label(o.paymentMethod).toLowerCase()}. {o.paymentMethod === "razorpay" ? "Refunds go back through Razorpay." : o.paymentMethod === "cod" ? "Send the money by UPI or bank transfer, then mark it refunded." : "Test payment, so no money moves."}</p>
                {closed && <p className="mt-4">Refund {money(r.status === "refunded" ? r.refundAmount : 0)}.{r.restocked && " Put back in stock."} {r.adminNote}</p>}
              </div>
              {!closed && (
                <ActionForm action={updateReturn} className="grid content-start gap-4"><input type="hidden" name="id" value={r.id} />
                  <Field name="status" label="Status" defaultValue={RETURN_STATUSES[RETURN_STATUSES.indexOf(r.status) + 1]} options={RETURN_STATUSES.map((x) => ({ value: x, label: label(x) }))} />
                  <Field name="refundAmount" label="Refund amount in rupees" inputMode="decimal" defaultValue={r.refundAmount / 100} />
                  <Field name="adminNote" label="Note for the customer" as="textarea" size={2} optional defaultValue={r.adminNote} />
                  {!r.restocked && <Check name="restock" label="Put the pieces back in stock" hint="Only after you have checked them." />}
                  <Submit busy="Saving">Save and email the customer</Submit>
                </ActionForm>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

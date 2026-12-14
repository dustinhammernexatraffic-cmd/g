import { and, count, desc, eq, like, or, sql } from "drizzle-orm";
import Link from "next/link";
import { Filters, Head, Nothing, Pager, SearchBox, Status } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, label, money } from "@/lib/format";
import { releaseExpiredHolds } from "@/lib/orders";
import { ORDER_STATUSES, orders, type OrderStatus } from "@/lib/schema";

export const metadata = { title: "Orders" };
const SIZE = 30;

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  await releaseExpiredHolds();
  const q = await searchParams;
  const status = ORDER_STATUSES.includes(q.status as OrderStatus) ? (q.status as OrderStatus) : "";
  const term = q.q?.trim();
  const where = and(status ? eq(orders.status, status) : undefined, term ? or(like(orders.number, `%${term}%`), like(orders.email, `%${term}%`), like(orders.phone, `%${term}%`), like(sql`json_extract(${orders.address}, '$.name')`, `%${term}%`), like(orders.invoiceNumber, `%${term}%`)) : undefined);
  const [{ n }] = await db.select({ n: count() }).from(orders).where(where);
  const pages = Math.max(1, Math.ceil(n / SIZE)), page = Math.min(pages, Math.max(1, Number(q.page) || 1));
  const list = await db.select().from(orders).where(where).orderBy(desc(orders.createdAt), desc(orders.id)).limit(SIZE).offset((page - 1) * SIZE);
  return (
    <>
      <Head title="Orders"><SearchBox placeholder="Order, name, email or phone" value={term} keep={{ status }} /><a href="/admin/export/orders" className="btn btn-line min-h-11">Download CSV</a></Head>
      <div className="mb-5"><Filters base="/admin/orders" name="status" value={status} keep={{ q: term }} options={[["", "All"], ...ORDER_STATUSES.map((x) => [x, label(x)] as [string, string])]} /></div>
      {list.length ? (
        <div className="sheet"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Payment</th><th className="text-right!">Total</th></tr></thead>
          <tbody>{list.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="link font-medium">{o.number}</Link><span className="block whitespace-nowrap text-soft">{formatDateTime(o.createdAt)}</span></td><td>{o.address.name}<span className="block text-soft">{o.address.city}</span></td><td><Status value={o.status} /></td><td><Status value={o.paymentStatus} /><span className="mt-0.5 block text-soft">{label(o.paymentMethod)}</span></td><td className="text-right font-medium">{money(o.total)}</td></tr>)}</tbody>
        </table></div>
      ) : <Nothing>No orders match.</Nothing>}
      <Pager page={page} pages={pages} base="/admin/orders" keep={{ status, q: term }} />
    </>
  );
}

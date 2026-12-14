import { and, count, desc, eq, like, notInArray, or, sum } from "drizzle-orm";
import Link from "next/link";
import { setBlocked } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { Head, Nothing, Pager, SearchBox } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, money, plural } from "@/lib/format";
import { orders, users } from "@/lib/schema";

export const metadata = { title: "Customers" };
const SIZE = 30;

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const term = q.q?.trim();
  const where = and(eq(users.role, "customer"), term ? or(like(users.name, `%${term}%`), like(users.email, `%${term}%`), like(users.phone, `%${term}%`)) : undefined);
  const [{ n }] = await db.select({ n: count() }).from(users).where(where);
  const pages = Math.max(1, Math.ceil(n / SIZE)), page = Math.min(pages, Math.max(1, Number(q.page) || 1));
  const [list, spend] = await Promise.all([
    db.select().from(users).where(where).orderBy(desc(users.createdAt)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ id: orders.userId, n: count(), total: sum(orders.total) }).from(orders).where(notInArray(orders.status, ["cancelled", "pending_payment"])).groupBy(orders.userId),
  ]);
  return (
    <>
      <Head title="Customers" text={`${plural(n, "account")}. People who check out as guests appear only under Orders.`}><SearchBox placeholder="Name, email or phone" value={term} /><a href="/admin/export/customers" className="btn btn-line min-h-11">Download CSV</a></Head>
      {list.length ? (
        <div className="sheet"><table><thead><tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Orders</th><th className="text-right!">Spent</th><th /></tr></thead><tbody>
          {list.map((u) => { const x = spend.find((y) => y.id === u.id); return <tr key={u.id}><td><span className="font-medium">{u.name}</span>{u.blocked && <span className="text-danger"> (blocked)</span>}<span className="block text-soft">{u.email}</span></td><td>{u.phone ?? "Not given"}</td><td className="whitespace-nowrap">{formatDate(u.createdAt)}</td><td>{x?.n ? <Link href={`/admin/orders?q=${encodeURIComponent(u.email)}`} className="link">{plural(x.n, "order")}</Link> : "None"}</td><td className="text-right">{money(Number(x?.total ?? 0))}</td><td className="text-right"><Act action={setBlocked.bind(null, u.id, !u.blocked)} confirm={u.blocked ? undefined : `Block ${u.name}? They are signed out and cannot sign in again.`}>{u.blocked ? "Unblock" : "Block"}</Act></td></tr>; })}
        </tbody></table></div>
      ) : <Nothing>{term ? "No customers match." : "No one has created an account yet."}</Nothing>}
      <Pager page={page} pages={pages} base="/admin/customers" keep={{ q: term }} />
    </>
  );
}

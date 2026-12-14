import { and, asc, count, eq, gte, inArray, lte, notInArray } from "drizzle-orm";
import Link from "next/link";
import { RankBars, SalesChart, type Bucket } from "@/components/admin/sales-chart";
import { Filters, Head, Nothing, Status } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { db } from "@/lib/db";
import { emailConfigured } from "@/lib/email";
import { formatDate, money, plural } from "@/lib/format";
import { razorpayEnabled, testPaymentsEnabled } from "@/lib/payments";
import { orderItems, orders, products, requests, returns, reviews } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;
const whole = (paise: number) => money(Math.round(paise / 100) * 100);
const dayKey = (d: Date) => new Date(d.getTime() + IST).toISOString().slice(0, 10);

export default async function Overview({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const days = ["7", "30", "90", "365"].includes(q.days ?? "") ? Number(q.days) : 30;
  // Days start at midnight in India.
  const today = new Date(`${dayKey(new Date())}T00:00:00+05:30`);
  const from = new Date(today.getTime() - (days - 1) * DAY), before = new Date(from.getTime() - days * DAY);

  const [s, rows, low, cats, [newOrders], [openReturns], [pending], [asks], recent] = await Promise.all([
    getSettings(),
    db.select().from(orders).where(and(gte(orders.createdAt, before), notInArray(orders.status, ["cancelled", "pending_payment"]))).orderBy(asc(orders.createdAt)),
    db.select({ id: products.id, name: products.name, stock: products.stock }).from(products).where(and(eq(products.status, "active"), lte(products.stock, 1))).orderBy(asc(products.stock), asc(products.name)),
    getCategories(),
    db.select({ n: count() }).from(orders).where(eq(orders.status, "placed")),
    db.select({ n: count() }).from(returns).where(inArray(returns.status, ["requested", "approved", "picked_up"])),
    db.select({ n: count() }).from(reviews).where(eq(reviews.status, "pending")),
    db.select({ n: count() }).from(requests).where(eq(requests.status, "new")),
    db.query.orders.findMany({ orderBy: (o, { desc }) => [desc(o.createdAt)], limit: 6 }),
  ]);
  const now = rows.filter((o) => o.createdAt >= from), prev = rows.filter((o) => o.createdAt < from);
  const sum = (l: typeof rows) => l.reduce((n, o) => n + o.total, 0);
  const sales = sum(now), was = sum(prev), avg = now.length ? Math.round(sales / now.length) : 0, wasAvg = prev.length ? Math.round(was / prev.length) : 0;

  // One bar per day, or per month for a year.
  const monthly = days === 365;
  const buckets = new Map<string, Bucket>();
  for (let t = from.getTime(); t <= today.getTime(); t += DAY) {
    const d = new Date(t), k = monthly ? dayKey(d).slice(0, 7) : dayKey(d);
    if (!buckets.has(k))
      buckets.set(k, {
        label: d.toLocaleDateString("en-IN", monthly ? { month: "short", timeZone: "Asia/Kolkata" } : { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }),
        long: monthly ? d.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : formatDate(d), sales: 0, orders: 0,
      });
  }
  for (const o of now) {
    const b = buckets.get(monthly ? dayKey(o.createdAt).slice(0, 7) : dayKey(o.createdAt));
    if (b) { b.sales += o.total; b.orders++; }
  }

  const items = now.length ? await db.select({ i: orderItems, categoryId: products.categoryId }).from(orderItems).leftJoin(products, eq(products.id, orderItems.productId)).where(inArray(orderItems.orderId, now.map((o) => o.id))) : [];
  const group = (key: (x: (typeof items)[number]) => string) => {
    const m = new Map<string, { value: number; n: number }>();
    for (const x of items) { const k = key(x), e = m.get(k) ?? { value: 0, n: 0 }; e.value += x.i.unitPrice * x.i.quantity - x.i.discount; e.n += x.i.quantity; m.set(k, e); }
    return [...m].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.value - a.value);
  };
  const byCat = group((x) => { const c = cats.find((c) => c.id === x.categoryId); return (c?.parentId ? cats.find((p) => p.id === c.parentId) : c)?.name ?? "Deleted products"; });
  const byProduct = group((x) => x.i.name).slice(0, 6);

  const change = (a: number, b: number) => {
    if (!b) return "No earlier period to compare";
    const pct = Math.round(((a - b) / b) * 100);
    return pct ? `${pct > 0 ? "Up" : "Down"} ${Math.abs(pct)}% on the ${days} days before` : `About the same as the ${days} days before`;
  };
  const tiles = [
    ["Sales, with GST", whole(sales), change(sales, was)],
    ["Orders", now.length.toLocaleString("en-IN"), change(now.length, prev.length)],
    ["Average order", whole(avg), change(avg, wasAvg)],
    ["GST included", whole(now.reduce((n, o) => n + o.tax, 0)), "Inside the sales figure"],
  ];
  const todo = [
    [newOrders.n, plural(newOrders.n, "new order"), "/admin/orders?status=placed"], [openReturns.n, plural(openReturns.n, "open return"), "/admin/returns"],
    [pending.n, plural(pending.n, "review to check", "reviews to check"), "/admin/reviews"], [asks.n, plural(asks.n, "new request"), "/admin/requests"],
  ].filter((t) => t[0]) as [number, string, string][];
  const setup = [
    !razorpayEnabled() && (testPaymentsEnabled() ? "Online payment is in test mode. Add Razorpay keys before you open the shop." : "Online payment is off. Add Razorpay keys to turn it on."),
    !emailConfigured() && "Emails are saved here but not sent. Add your SMTP details to send them.",
    !s.gstin && "Your GSTIN is missing, so invoices are marked as test copies.",
    (!s.phone || !s.email) && "Add a phone number and email so customers can reach you.",
    !s.whatsapp && "Add your WhatsApp number to send chats to your phone.",
  ].filter(Boolean) as string[];

  return (
    <>
      <Head title="Overview"><Filters base="/admin" name="days" value={String(days)} options={[["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["365", "12 months"]]} /></Head>
      {now.some((o) => o.isSample) && <p className="mb-5 text-soft">These figures include sample orders. <Link href="/admin/settings#samples" className="link">Remove sample data</Link></p>}
      <dl className="grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([k, v, note]) => <div key={k} className="bg-white p-5 md:p-6"><dt className="text-soft">{k}</dt><dd className="mt-1 font-display text-3xl">{v}</dd><dd className="mt-1 text-[0.95rem] text-soft">{note}</dd></div>)}
      </dl>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="panel min-w-0"><SalesChart data={[...buckets.values()]} title={monthly ? "Sales by month" : "Sales by day"} /></section>
        <div className="grid gap-6">
          <section className="panel"><h2 className="h3">Waiting for you</h2>{todo.length ? <ul className="mt-3 grid gap-2">{todo.map(([, text, href]) => <li key={href}><Link href={href} className="link">{text}</Link></li>)}</ul> : <p className="mt-2 text-soft">Nothing right now.</p>}</section>
          {setup.length > 0 && <section className="cut bg-champagne-50 p-5 md:p-7"><h2 className="h3">Before you open</h2><ul className="mt-3 grid gap-2.5">{setup.map((t) => <li key={t}>{t}</li>)}</ul><Link href="/admin/settings" className="link mt-4 inline-block font-medium">Open settings</Link></section>}
        </div>
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <section className="panel min-w-0"><h2 className="h3 mb-5">Sales by category</h2>{byCat.length ? <RankBars rows={byCat.map((c) => ({ name: c.name, value: c.value, note: plural(c.n, "piece") }))} /> : <p className="text-soft">No sales in this period.</p>}</section>
        <section className="panel min-w-0"><h2 className="h3 mb-5">Top products</h2>{byProduct.length ? <RankBars rows={byProduct.map((p) => ({ name: p.name, value: p.value, note: `${p.n} sold` }))} /> : <p className="text-soft">No sales in this period.</p>}</section>
      </div>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="min-w-0">
          <div className="mb-3 flex items-baseline justify-between gap-4"><h2 className="h3">Latest orders</h2><a href="/admin/export/orders" className="link">Download all orders (CSV)</a></div>
          {recent.length ? <div className="sheet"><table><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="text-right!">Total</th></tr></thead><tbody>{recent.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="link font-medium">{o.number}</Link><span className="block text-soft">{formatDate(o.createdAt)}</span></td><td>{o.address.name}</td><td><Status value={o.status} /></td><td className="text-right">{money(o.total)}</td></tr>)}</tbody></table></div> : <Nothing>No orders yet.</Nothing>}
        </section>
        <section className="panel"><h2 className="h3">Low stock</h2><p className="mt-1 text-soft">{plural(low.length, "product")} with one piece or none.</p><ul className="mt-3 grid gap-2">{low.slice(0, 7).map((p) => <li key={p.id} className="flex justify-between gap-4"><Link href={`/admin/products/${p.id}`} className="min-w-0 truncate hover:underline">{p.name}</Link><span className={p.stock ? "text-soft" : "font-medium text-danger"}>{p.stock || "None"}</span></li>)}</ul>{low.length > 7 && <Link href="/admin/products?stock=low" className="link mt-4 inline-block">See all</Link>}</section>
      </div>
    </>
  );
}

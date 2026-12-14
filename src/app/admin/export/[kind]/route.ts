import { asc, desc, eq } from "drizzle-orm";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderItems, orders, products, subscribers, users } from "@/lib/schema";

const rs = (paise: number) => (paise / 100).toFixed(2);
// A leading quote stops a spreadsheet from running a cell that starts like a formula.
const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const when = (d: Date | null) => (d ? d.toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }) : "");

const EXPORTS: Record<string, () => Promise<unknown[][]>> = {
  orders: async () => {
    const [list, items] = await Promise.all([db.select().from(orders).orderBy(desc(orders.createdAt)), db.select().from(orderItems)]);
    return [
      ["Order", "Date", "Status", "Payment", "Payment status", "Customer", "Email", "Phone", "City", "State", "PIN", "Items", "Subtotal", "Discount", "Shipping", "COD fee", "GST included", "Total", "Invoice", "Invoice date", "Customer GSTIN", "Sample"],
      ...list.map((o) => [o.number, when(o.createdAt), o.status, o.paymentMethod, o.paymentStatus, o.address.name, o.email, o.phone, o.address.city, o.address.state, o.address.pincode, items.filter((i) => i.orderId === o.id).map((i) => `${i.quantity} x ${i.sku}`).join("; "), rs(o.subtotal), rs(o.discount), rs(o.shipping), rs(o.codFee), rs(o.tax), rs(o.total), o.invoiceNumber, when(o.invoicedAt), o.gstin, o.isSample ? "yes" : "no"]),
    ];
  },
  products: async () => {
    const list = await db.select().from(products).orderBy(asc(products.sku));
    return [["SKU", "Name", "Status", "Price", "Earlier price", "Stock", "Sold", "Gemstone", "Carat", "Metal", "Purity", "Certified", "Report number", "HSN", "GST %", "Sample"], ...list.map((p) => [p.sku, p.name, p.status, rs(p.price), p.comparePrice ? rs(p.comparePrice) : "", p.stock, p.sold, p.gemstone, p.carat, p.metal, p.purity, p.certified ? "yes" : "no", p.certNumber, p.hsn, p.gstRate, p.isSample ? "yes" : "no"])];
  },
  customers: async () => {
    const list = await db.select().from(users).where(eq(users.role, "customer")).orderBy(desc(users.createdAt));
    return [["Name", "Email", "Phone", "Joined", "Blocked"], ...list.map((u) => [u.name, u.email, u.phone, when(u.createdAt), u.blocked ? "yes" : "no"])];
  },
  subscribers: async () => [["Email", "Joined"], ...(await db.select().from(subscribers).orderBy(desc(subscribers.createdAt))).map((x) => [x.email, when(x.createdAt)])],
};

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if ((await getUser())?.role !== "admin" || !Object.hasOwn(EXPORTS, kind)) return new Response("Not found", { status: 404 });
  const csv = (await EXPORTS[kind]()).map((r) => r.map(cell).join(",")).join("\r\n");
  // The mark at the start makes Excel read the file as UTF-8.
  return new Response(`﻿${csv}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${kind}-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "private, no-store" } });
}

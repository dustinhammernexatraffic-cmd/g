import { count, eq, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Sidebar } from "@/components/admin/sidebar";
import { Toaster } from "@/components/ui/toast";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { orders, requests, returns, reviews } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [s, [o], [r], [v], [q]] = await Promise.all([
    getSettings(),
    db.select({ n: count() }).from(orders).where(eq(orders.status, "placed")),
    db.select({ n: count() }).from(returns).where(inArray(returns.status, ["requested", "approved", "picked_up"])),
    db.select({ n: count() }).from(reviews).where(eq(reviews.status, "pending")),
    db.select({ n: count() }).from(requests).where(eq(requests.status, "new")),
  ]);
  return (
    <div className="min-h-dvh bg-ivory lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <Sidebar
        brand={s.brandName}
        groups={[
          ["Sales", [["/admin", "Overview"], ["/admin/orders", "Orders", o.n], ["/admin/returns", "Returns", r.n], ["/admin/customers", "Customers"], ["/admin/coupons", "Coupons"]]],
          ["Catalogue", [["/admin/products", "Products"], ["/admin/categories", "Categories"], ["/admin/certificates", "Certificates"], ["/admin/reviews", "Reviews", v.n]]],
          ["Website", [["/admin/banners", "Banners"], ["/admin/content", "Content"], ["/admin/requests", "Requests", q.n], ["/admin/emails", "Emails"], ["/admin/settings", "Settings"]]],
        ]}
        footer={<div className="grid gap-2 text-[0.95rem] text-mist"><p>{user.name}</p><Link href="/" className="hover:text-white">View the shop</Link><form action={logout}><button type="submit" className="hover:text-white">Sign out</button></form></div>}
      />
      <main className="mx-auto w-full max-w-[84rem] min-w-0 px-5 py-8 md:px-9 md:py-10">{children}</main>
      <Toaster />
    </div>
  );
}

import type { Metadata } from "next";
import { logout } from "@/app/actions/auth";
import { NavLinks } from "@/components/nav-links";
import { PageHead } from "@/components/ui/bits";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  return (
    <>
      <PageHead title={`Hello, ${user.name.split(" ")[0]}`} text={user.email} />
      <div className="wrap grid items-start gap-10 py-10 md:py-14 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-20">
        <div className="no-bar -mx-5 flex items-center gap-1 overflow-x-auto px-5 lg:mx-0 lg:grid lg:px-0">
          <NavLinks label="Account" className="flex gap-1 lg:grid" links={[["/account", "Orders"], ["/account/addresses", "Addresses"], ["/account/profile", "Details"], ["/wishlist", "Wishlist"], ...(user.role === "admin" ? ([["/admin", "Store admin"]] as [string, string][]) : [])]} />
          <form action={logout}><button type="submit" className="cut-sm px-4 py-2.5 whitespace-nowrap text-soft hover:bg-ivory hover:text-ink">Sign out</button></form>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}

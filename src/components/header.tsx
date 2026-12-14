import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { getUser } from "@/lib/auth";
import { getHeaderCounts } from "@/lib/cart";
import { getCategoryTree } from "@/lib/catalog";
import { db } from "@/lib/db";
import { banners } from "@/lib/schema";
import { getSettings } from "@/lib/settings";
import { Announcement } from "./announcement";
import { HeaderNav, MobileMenu, SearchButton, type Menu } from "./header-nav";
import { BagIcon, HeartIcon, UserIcon } from "./ui/icons";
import { Mark } from "./ui/bits";

export async function buildMenus(): Promise<Menu[]> {
  const tree = await getCategoryTree();
  const group = (c: (typeof tree)[number]) => ({
    title: c.name,
    href: `/shop/${c.slug}`,
    links: c.children.map((s) => ({ label: s.name, local: s.localName, href: `/shop/${c.slug}/${s.slug}` })),
  });
  const of = (kind: string) => tree.filter((c) => c.kind === kind).map(group);
  return [
    { label: "Gemstones", groups: of("gemstone"), all: { label: "All gemstones", href: "/shop/gemstones" }, extra: [{ label: "Certified natural gemstones", href: "/shop/certified" }, { label: "Astrology collection", href: "/shop/astrology" }, { label: "Verify a certificate", href: "/certificate-verification" }] },
    { label: "Jewellery", groups: of("jewellery"), all: { label: "All jewellery", href: "/shop/jewellery" }, extra: [{ label: "Custom design", href: "/custom-design" }, { label: "Gift finder", href: "/finder/gift" }, { label: "Offers", href: "/shop/offers" }] },
    { label: "Rudraksha", groups: of("spiritual"), all: { label: "All rudraksha and spiritual", href: "/shop/rudraksha" }, extra: [{ label: "Healing stones collection", href: "/shop/healing" }] },
    {
      label: "Find your stone",
      groups: [
        { title: "Finders", links: [{ label: "Gemstone finder", href: "/finder/gemstone" }, { label: "Birthstone finder", href: "/finder/birthstone" }, { label: "Zodiac finder", href: "/finder/zodiac" }, { label: "Gift finder", href: "/finder/gift" }] },
        { title: "Help from a person", links: [{ label: "Book a consultation", href: "/consultation" }, { label: "Upload your own design", href: "/custom-design" }, { label: "Verify a certificate", href: "/certificate-verification" }] },
        { title: "Read first", links: [{ label: "Journal and buying guides", href: "/blog" }, { label: "Questions and answers", href: "/faqs" }] },
      ],
    },
  ];
}

export async function Header() {
  const [s, user, counts, menus, notes] = await Promise.all([
    getSettings(), getUser(), getHeaderCounts(), buildMenus(),
    db.select().from(banners).where(and(eq(banners.slot, "announcement"), eq(banners.active, true))).orderBy(asc(banners.sort)),
  ]);
  const icon = "relative grid size-11 place-items-center transition-colors hover:text-champagne";
  const badge = "cut-sm absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center bg-champagne px-1 text-[0.78rem] leading-none font-semibold text-navy";
  return (
    <>
      {notes.length > 0 && <Announcement items={notes.map((n) => ({ title: n.title, href: n.ctaHref }))} />}
      <header className="no-print on-dark sticky top-0 z-40 bg-navy text-white">
        <div className="wrap relative flex h-16 items-center gap-3 lg:h-[4.75rem] xl:gap-8">
          <MobileMenu menus={menus} signedIn={Boolean(user)} />
          <Link href="/" className="flex items-center gap-2.5 max-xl:mr-auto" aria-label={`${s.brandName}, home`}>
            <Mark className="size-8 text-champagne max-[22rem]:hidden lg:size-9" />
            <span className="font-display text-[1.5rem] leading-none tracking-[-0.01em] lg:text-[1.7rem]">{s.brandName}</span>
          </Link>
          <HeaderNav menus={menus} />
          <div className="flex items-center lg:gap-1">
            <SearchButton className={icon} />
            <Link href={user ? (user.role === "admin" ? "/admin" : "/account") : "/login"} className={`${icon} max-sm:hidden`} aria-label={user ? `Account of ${user.name}` : "Sign in"}><UserIcon size={22} /></Link>
            <Link href="/wishlist" className={icon} aria-label={`Wishlist, ${counts.wishlist} saved`}>
              <HeartIcon size={22} />
              {counts.wishlist > 0 && <span className={badge}>{counts.wishlist}</span>}
            </Link>
            <Link href="/cart" className={`${icon} -mr-2`} aria-label={`Bag, ${counts.cart} items`}>
              <BagIcon size={22} />
              {counts.cart > 0 && <span className={badge}>{counts.cart}</span>}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

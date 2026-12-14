"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/format";
import { ArrowRightIcon, CaretDownIcon, ListIcon, MagnifyingGlassIcon, XIcon } from "./ui/icons";

type MenuLink = { label: string; href: string; local?: string | null };
export type Menu = { label: string; groups: { title: string; href?: string; links: MenuLink[] }[]; all?: MenuLink; extra?: MenuLink[] };

const DIRECT: MenuLink[] = [{ label: "New arrivals", href: "/shop/new-arrivals" }, { label: "Custom design", href: "/custom-design" }, { label: "About", href: "/about" }];

export function HeaderNav({ menus }: { menus: Menu[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nav = useRef<HTMLElement>(null);
  const path = usePathname();

  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      nav.current?.querySelector<HTMLElement>(`[aria-expanded=true]`)?.focus();
      setOpen(null);
    };
    const away = (e: Event) => { if (!nav.current?.contains(e.target as Node)) setOpen(null); };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", away); };
  }, [open]);

  const later = (v: string | null, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(v), ms); };
  const mouse = (e: React.PointerEvent) => e.pointerType === "mouse";
  const item = "relative flex h-full items-center gap-1 px-3 text-[1.02rem] whitespace-nowrap transition-colors hover:text-champagne xl:px-3.5";

  return (
    <nav ref={nav} aria-label="Main" className="mx-auto hidden h-full xl:block" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget) && e.relatedTarget) setOpen(null); }}>
      <ul className="flex h-full">
        {menus.map((m) => {
          const on = open === m.label;
          return (
            <li key={m.label} onPointerEnter={(e) => mouse(e) && later(m.label, open ? 60 : 140)} onPointerLeave={(e) => mouse(e) && later(null, 220)}>
              <button type="button" aria-expanded={on} aria-controls={`menu-${m.label}`} onClick={() => { clearTimeout(timer.current); setOpen(on ? null : m.label); }} className={`${item} ${on ? "text-champagne" : ""}`}>
                {m.label}
                <CaretDownIcon size={13} className={`transition-transform duration-300 ${on ? "rotate-180" : ""}`} />
              </button>
              <div id={`menu-${m.label}`} hidden={!on} className="absolute inset-x-0 top-full max-h-[calc(100dvh-7rem)] overflow-y-auto bg-white text-ink shadow-[0_40px_60px_-30px_rgb(9_18_48/0.5)] [animation:enter_.35s_var(--ease-out)]">
                <div className="px-10 py-9">
                  <MegaBody menu={m} />
                  {(m.all || m.extra) && (
                    <p className="mt-8 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-5">
                      {m.all && <Link href={m.all.href} className="inline-flex items-center gap-2 font-semibold hover:underline hover:underline-offset-4">{m.all.label} <ArrowRightIcon size={16} /></Link>}
                      {m.extra?.map((l) => <Link key={l.href} href={l.href} className="link">{l.label}</Link>)}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
        {DIRECT.map((l) => (
          <li key={l.href}><Link href={l.href} aria-current={path === l.href ? "page" : undefined} className={item}>{l.label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

function MegaBody({ menu }: { menu: Menu }) {
  const n = menu.groups.reduce((s, g) => s + g.links.length, 0);
  // Two long groups flow in columns. Many short groups sit side by side.
  const long = menu.groups.length <= 2 && n > 8;
  return (
    <div className={long ? "grid gap-10 " + (menu.groups.length === 2 ? "xl:grid-cols-2" : "") : "grid gap-8"} style={long ? undefined : { gridTemplateColumns: `repeat(${menu.groups.length}, minmax(0, 1fr))` }}>
      {menu.groups.map((g) => (
        <div key={g.title}>
          <p className="font-display text-[1.25rem]">{g.href ? <Link href={g.href} className="hover:underline hover:decoration-champagne-600/60 hover:underline-offset-4">{g.title}</Link> : g.title}</p>
          <ul className={`mt-3 ${long ? "columns-3 gap-x-6" : ""}`}>
            {g.links.map((l) => (
              <li key={l.href} className="break-inside-avoid">
                <Link href={l.href} className="block py-1 text-soft transition-colors hover:text-ink">
                  {l.label}
                  {l.local && <span className="text-champagne-600"> {l.local}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function useDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => ref.current?.close(), [path]);
  return { ref, open: () => ref.current?.showModal(), close: () => ref.current?.close(), backdrop: (e: React.MouseEvent) => { if (e.target === ref.current) ref.current?.close(); } };
}

export function MobileMenu({ menus, signedIn }: { menus: Menu[]; signedIn: boolean }) {
  const d = useDialog();
  return (
    <div className="xl:hidden">
      <button type="button" onClick={d.open} className="-ml-2 grid size-11 place-items-center" aria-label="Open menu"><ListIcon size={24} /></button>
      <dialog ref={d.ref} onClick={d.backdrop} aria-label="Menu" className="m-0 h-dvh w-[min(24rem,90vw)] overflow-y-auto overscroll-contain bg-white text-ink open:[animation:enter_.3s_var(--ease-out)]">
        <div className="flex min-h-full flex-col px-5 pt-3 pb-8">
          <div className="flex items-center justify-between">
            <span className="font-display text-xl">Menu</span>
            <button type="button" onClick={d.close} className="-mr-2 grid size-11 place-items-center" aria-label="Close menu"><XIcon size={22} /></button>
          </div>
          {menus.map((m) => (
            <details key={m.label} name="menu" className="group border-b border-line">
              <summary className="flex min-h-14 list-none items-center justify-between text-lg">{m.label}<CaretDownIcon size={16} className="transition-transform group-open:rotate-180" /></summary>
              <div className="grid gap-5 pb-5">
                {m.all && <Link href={m.all.href} className="font-semibold">{m.all.label}</Link>}
                {m.groups.map((g) => (
                  <div key={g.title}>
                    <p className="font-display text-lg">{g.href ? <Link href={g.href}>{g.title}</Link> : g.title}</p>
                    <ul className="mt-1 grid grid-cols-2 gap-x-4">
                      {g.links.map((l) => <li key={l.href}><Link href={l.href} className="block py-2 leading-snug text-soft">{l.label}</Link></li>)}
                    </ul>
                  </div>
                ))}
                {m.extra && <ul>{m.extra.map((l) => <li key={l.href}><Link href={l.href} className="block py-2">{l.label}</Link></li>)}</ul>}
              </div>
            </details>
          ))}
          <ul>
            {[...DIRECT.slice(0, 2), { label: "Bestsellers", href: "/shop/bestsellers" }, ...DIRECT.slice(2), { label: "Journal", href: "/blog" }].map((l) => (
              <li key={l.href} className="border-b border-line"><Link href={l.href} className="flex min-h-14 items-center text-lg">{l.label}</Link></li>
            ))}
          </ul>
          <div className="mt-auto grid gap-3 pt-8">
            <Link href={signedIn ? "/account" : "/login"} className="btn btn-primary">{signedIn ? "Your account" : "Sign in or register"}</Link>
            <Link href="/track-order" className="btn btn-line">Track an order</Link>
          </div>
        </div>
      </dialog>
    </div>
  );
}

type Hit = { products: { slug: string; name: string; price: number; image: string | null }[]; categories: { label: string; href: string }[]; total: number };

export function SearchButton({ className }: { className: string }) {
  const d = useDialog();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hit, setHit] = useState<Hit | null>(null);
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) return setHit(null);
    const stop = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: stop.signal });
        if (r.ok) setHit(await r.json());
      } catch {}
    }, 180);
    return () => { clearTimeout(t); stop.abort(); };
  }, [term]);

  const submit = (e: React.FormEvent) => { e.preventDefault(); if (term) { d.close(); router.push(`/search?q=${encodeURIComponent(term)}`); } };
  const popular = [["Blue sapphire", "/shop/precious-gemstones/blue-sapphire"], ["Emerald", "/shop/precious-gemstones/emerald"], ["Engagement rings", "/shop/rings/engagement-rings"], ["Jhumkas", "/shop/earrings/traditional-earrings"], ["Rudraksha mala", "/shop/rudraksha/rudraksha-mala"]];

  return (
    <>
      <button type="button" onClick={d.open} className={className} aria-label="Search"><MagnifyingGlassIcon size={22} /></button>
      <dialog ref={d.ref} onClick={d.backdrop} aria-label="Search the store" className="m-0 max-h-dvh w-full overflow-y-auto bg-white text-ink open:[animation:enter_.3s_var(--ease-out)]">
        <div className="wrap max-w-4xl! py-6 md:py-10">
          <form onSubmit={submit} role="search" className="flex items-center gap-3 border-b-2 border-navy">
            <MagnifyingGlassIcon size={24} className="shrink-0" aria-hidden />
            <label className="sr-only" htmlFor="site-search">Search for stones, jewellery or a product code</label>
            <input id="site-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoFocus autoComplete="off" placeholder="Try ruby or jhumkas" className="h-14 w-full bg-transparent font-display text-xl outline-none placeholder:text-[#6a7390] md:text-2xl [&::-webkit-search-cancel-button]:hidden" />
            <button type="button" onClick={d.close} className="-mr-2 grid size-11 shrink-0 place-items-center" aria-label="Close search"><XIcon size={22} /></button>
          </form>
          <div className="min-h-40 pt-6" aria-live="polite">
            {!hit && (
              <>
                <p className="font-medium">Often searched</p>
                <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">{popular.map(([l, h]) => <li key={h}><Link href={h} className="link">{l}</Link></li>)}</ul>
              </>
            )}
            {hit && hit.total === 0 && hit.categories.length === 0 && <p className="text-soft">Nothing matches “{term}”. Try a stone name, a colour or a type of jewellery.</p>}
            {hit && hit.categories.length > 0 && <ul className="mb-5 flex flex-wrap gap-x-6 gap-y-2">{hit.categories.map((c) => <li key={c.href}><Link href={c.href} className="link">{c.label}</Link></li>)}</ul>}
            {hit && hit.products.length > 0 && (
              <>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {hit.products.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/product/${p.slug}`} className="flex items-center gap-4 py-2.5 hover:bg-ivory">
                        <span className="cut-sm relative size-16 shrink-0 overflow-hidden bg-ivory-200">{p.image && <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />}</span>
                        <span className="min-w-0"><span className="block leading-snug font-medium">{p.name}</span><span className="text-soft">{money(p.price)}</span></span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={submit} className="btn btn-primary mt-5">See all {hit.total} results</button>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

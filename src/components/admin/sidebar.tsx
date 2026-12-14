"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ListIcon, XIcon } from "../ui/icons";

export type NavGroup = [string, [href: string, text: string, waiting?: number][]][];

function Links({ groups }: { groups: NavGroup }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="grid gap-6">
      {groups.map(([title, links]) => (
        <div key={title}>
          <p className="mb-1.5 px-3 text-[0.9rem] text-mist/80">{title}</p>
          <ul>
            {links.map(([href, text, n]) => {
              const on = href === "/admin" ? path === href : path.startsWith(href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={on ? "page" : undefined} className={`cut-sm flex items-center justify-between gap-3 px-3 py-2 transition-colors ${on ? "bg-white/14 text-white" : "text-mist hover:bg-white/8 hover:text-white"}`}>
                    {text}{n ? <span className="cut-sm min-w-6 bg-champagne px-1.5 text-center text-[0.85rem] font-semibold text-navy">{n}<span className="sr-only"> waiting</span></span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ brand, groups, footer }: { brand: string; groups: NavGroup; footer: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => dialog.current?.close(), [path]);
  return (
    <>
      <aside className="on-dark sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto bg-navy-950 px-4 py-7 text-white lg:flex">
        <Link href="/admin" className="px-3 font-display text-2xl">{brand}</Link>
        <Links groups={groups} />
        <div className="mt-auto px-3">{footer}</div>
      </aside>
      <div className="on-dark sticky top-0 z-20 flex items-center justify-between bg-navy-950 px-5 py-2.5 text-white lg:hidden">
        <Link href="/admin" className="font-display text-xl">{brand}</Link>
        <button type="button" aria-label="Open menu" onClick={() => dialog.current?.showModal()} className="-mr-2 grid size-11 place-items-center"><ListIcon size={26} /></button>
      </div>
      <dialog ref={dialog} aria-label="Menu" className="on-dark m-0 h-dvh w-[min(20rem,86vw)] overflow-y-auto bg-navy-950 p-5 text-white" onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
        <button type="button" aria-label="Close menu" onClick={() => dialog.current?.close()} className="mb-3 ml-auto grid size-11 place-items-center"><XIcon size={24} /></button>
        <Links groups={groups} />
        <div className="mt-8 px-3">{footer}</div>
      </dialog>
    </>
  );
}

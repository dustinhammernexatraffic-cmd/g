"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ links, label, className, prefix }: { links: [string, string][]; label: string; className?: string; prefix?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className={className}>
      {links.map(([href, text]) => {
        const on = path === href || (prefix && path.startsWith(`${href}/`));
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`cut-sm px-4 py-2.5 whitespace-nowrap transition-colors ${on ? "bg-navy text-white" : "hover:bg-ivory"}`}>{text}</Link>;
      })}
    </nav>
  );
}

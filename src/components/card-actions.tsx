"use client";

import Link from "next/link";
import { createContext, useContext, useOptimistic, useTransition } from "react";
import { addToCart, toggleWishlist } from "@/app/actions/cart";
import { COMPARE_MAX, toggleCompare, useCompare } from "./local-lists";
import { ArrowsLeftRightIcon, BagIcon, HeartIcon } from "./ui/icons";
import { toast } from "./ui/toast";

const Saved = createContext<number[]>([]);
export const SavedProvider = ({ ids, children }: { ids: number[]; children: React.ReactNode }) => <Saved value={ids}>{children}</Saved>;

export function WishlistButton({ id, name, withLabel, className = "" }: { id: number; name: string; withLabel?: boolean; className?: string }) {
  const saved = useContext(Saved).includes(id);
  const [on, setOn] = useOptimistic(saved);
  const [, start] = useTransition();
  const click = () =>
    start(async () => {
      setOn(!on);
      const r = await toggleWishlist(id);
      toast(r.message, r.saved ? { href: "/wishlist", cta: "View wishlist" } : { bad: !r.ok });
    });
  return (
    <button type="button" onClick={click} aria-pressed={on} aria-label={withLabel ? undefined : `Save ${name} to wishlist`} className={className || "cut-sm grid size-11 place-items-center bg-white/85 text-navy transition hover:bg-white active:scale-95"}>
      <HeartIcon size={20} weight={on ? "fill" : "regular"} className={on ? "text-danger" : ""} />
      {withLabel && (on ? "Saved" : "Save to wishlist")}
    </button>
  );
}

export function QuickAdd({ id, name, slug, hasOptions, soldOut }: { id: number; name: string; slug: string; hasOptions: boolean; soldOut: boolean }) {
  const [pending, start] = useTransition();
  const cls = "cut-sm grid size-11 shrink-0 place-items-center border border-navy/25 text-navy transition hover:border-navy hover:bg-navy hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-40";
  if (hasOptions || soldOut)
    return (
      <Link href={`/product/${slug}`} aria-label={soldOut ? `See ${name}` : `Choose a size for ${name}`} title={soldOut ? "See details" : "Choose a size"} className={cls}>
        <BagIcon size={20} />
      </Link>
    );
  return (
    <button
      type="button" disabled={pending} aria-label={`Add ${name} to bag`} title="Add to bag" className={cls}
      onClick={() => start(async () => { const r = await addToCart(id); toast(r.message, r.ok ? { href: "/cart", cta: "View bag" } : { bad: true }); })}
    >
      <BagIcon size={20} weight={pending ? "fill" : "regular"} />
    </button>
  );
}

export function CompareToggle({ id, name, className = "" }: { id: number; name: string; className?: string }) {
  const on = useCompare().includes(id);
  const click = () => {
    const r = toggleCompare(id);
    if (r === "full") toast(`You can compare up to ${COMPARE_MAX} pieces.`, { bad: true, href: "/compare", cta: "View" });
    else if (r === "added") toast(`${name} added to compare.`, { href: "/compare", cta: "Compare" });
  };
  return (
    <button type="button" onClick={click} aria-pressed={on} className={`inline-flex min-h-9 items-center gap-1.5 text-[0.95rem] transition hover:text-ink ${on ? "font-medium text-ink" : "text-soft"} ${className}`}>
      <ArrowsLeftRightIcon size={17} weight={on ? "bold" : "regular"} />
      {on ? "In compare" : "Compare"}
      <span className="sr-only">: {name}</span>
    </button>
  );
}

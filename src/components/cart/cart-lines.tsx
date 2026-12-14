"use client";

import Image from "next/image";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { setQuantity } from "@/app/actions/cart";
import type { CartLine } from "@/lib/cart";
import { money, pieceName } from "@/lib/format";
import { MinusIcon, PlusIcon, TrashIcon } from "../ui/icons";
import { toast } from "../ui/toast";
import { variantText } from "./variant-text";

export const CartLines = ({ lines }: { lines: CartLine[] }) => <ul className="divide-y divide-line border-y border-line">{lines.map((l) => <Line key={l.id} l={l} />)}</ul>;

function Line({ l }: { l: CartLine }) {
  const [qty, setQty] = useOptimistic(l.quantity);
  const [pending, start] = useTransition();
  const set = (n: number) =>
    start(async () => {
      setQty(n);
      const r = await setQuantity(l.id, n);
      if (!r.ok || n === 0) toast(r.message, { bad: !r.ok });
    });
  return (
    <li className={`grid grid-cols-[6rem_1fr] gap-x-5 py-6 transition-opacity sm:grid-cols-[8rem_1fr_auto] ${qty === 0 ? "opacity-40" : ""}`}>
      <Link href={`/product/${l.slug}`} className="cut relative block aspect-square overflow-hidden bg-ivory-200" tabIndex={-1} aria-hidden>{l.image && <Image src={l.image} alt="" fill sizes="8rem" className="object-cover" />}</Link>
      <div className="min-w-0">
        <h2 className="text-lg leading-snug font-medium"><Link href={`/product/${l.slug}`} className="hover:underline hover:underline-offset-4">{pieceName(l.name)}</Link></h2>
        {variantText(l.variant) && <p className="mt-0.5 text-soft">{variantText(l.variant)}</p>}
        <p className="mt-0.5 text-soft">{money(l.unitPrice)}{l.quantity > 1 && " each"}</p>
        {!l.available && <p className="error mt-1">{l.stock > 0 ? `Only ${l.stock} left. Please lower the quantity.` : "This piece has sold out. Please remove it."}</p>}
        <div className="mt-3 flex items-center gap-3">
          <div role="group" aria-label={`Quantity of ${l.name}`} className="cut-sm flex items-center border border-navy/25">
            <button type="button" disabled={pending || qty <= 1} onClick={() => set(qty - 1)} aria-label="One less" className="grid size-10 place-items-center disabled:opacity-35"><MinusIcon size={15} /></button>
            <span className="min-w-6 text-center" aria-live="polite">{qty}</span>
            <button type="button" disabled={pending || qty >= l.stock} onClick={() => set(qty + 1)} aria-label="One more" className="grid size-10 place-items-center disabled:opacity-35"><PlusIcon size={15} /></button>
          </div>
          <button type="button" disabled={pending} onClick={() => set(0)} className="inline-flex min-h-10 items-center gap-1.5 text-soft hover:text-danger"><TrashIcon size={18} /> Remove<span className="sr-only"> {l.name}</span></button>
        </div>
      </div>
      <p className="text-lg font-semibold max-sm:col-start-2 max-sm:mt-2">{money(l.unitPrice * l.quantity)}</p>
    </li>
  );
}

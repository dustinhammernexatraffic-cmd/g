"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { addToCart } from "@/app/actions/cart";
import { money } from "@/lib/format";
import { variantPrice } from "@/lib/pricing";
import type { ProductOption } from "@/lib/schema";
import { CompareToggle, WishlistButton } from "../card-actions";
import { Price } from "../ui/bits";
import { MinusIcon, PlusIcon, RulerIcon, XIcon } from "../ui/icons";
import { toast } from "../ui/toast";

type Props = { id: number; name: string; price: number; was: number | null; stock: number; options: ProductOption[]; note: string };

export function BuyBox({ id, name, price, was, stock, options, note }: Props) {
  const [chosen, setChosen] = useState<Record<string, string>>(() => Object.fromEntries(options.filter((o) => /metal|chain/i.test(o.name)).map((o) => [o.name, o.values[0].label])));
  const [qty, setQty] = useState(1);
  const [missing, setMissing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const guide = useRef<HTMLDialogElement>(null);
  const extra = variantPrice(price, options, chosen) - price;
  const max = Math.min(stock, 20);

  const add = (then?: () => void) => {
    const gap = options.find((o) => !chosen[o.name]);
    setMissing(gap?.name ?? null);
    if (gap) return document.getElementById(`opt-${gap.name}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    start(async () => {
      const r = await addToCart(id, chosen, qty);
      if (r.ok && then) then();
      else toast(r.message, r.ok ? { href: "/cart", cta: "View bag" } : { bad: true });
    });
  };

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-[1.65rem] leading-tight" aria-live="polite"><Price price={price + extra} was={was ? was + extra : null} /></p>
        <p className="mt-1 text-[0.95rem] text-soft">{note}</p>
      </div>

      {options.map((o) => (
        <fieldset key={o.name} id={`opt-${o.name}`}>
          <legend className="label flex w-full items-center justify-between gap-4">
            <span>{o.name}{chosen[o.name] && <span className="font-normal text-soft">: {chosen[o.name]}</span>}</span>
            {/ring size/i.test(o.name) && <button type="button" onClick={() => guide.current?.showModal()} className="link inline-flex items-center gap-1.5 font-normal"><RulerIcon size={18} /> Size guide</button>}
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {o.values.map((v) => (
              <label key={v.label} className="cut-sm grid min-h-11 min-w-12 place-items-center border border-navy/25 px-3.5 text-center transition-colors hover:border-navy has-checked:border-navy has-checked:bg-navy has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy-500">
                <input type="radio" name={o.name} value={v.label} checked={chosen[o.name] === v.label} onChange={() => { setChosen({ ...chosen, [o.name]: v.label }); setMissing(null); }} className="sr-only" />
                <span>{v.label}{v.delta ? ` (+${money(v.delta)})` : ""}</span>
              </label>
            ))}
          </div>
          {missing === o.name && <p role="alert" className="error mt-2">Please choose: {o.name.toLowerCase()}.</p>}
        </fieldset>
      ))}

      {stock > 0 ? (
        <>
          <p className={stock <= 3 ? "font-medium text-emerald" : "text-emerald"}>{stock === 1 ? "In stock. This is the only one." : stock <= 3 ? `In stock. Only ${stock} left.` : "In stock"}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {max > 1 && (
              <div className="cut-sm flex items-center justify-between border border-[#9aa1b5] sm:col-span-2 sm:w-40" role="group" aria-label="Quantity">
                <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="One less" className="grid size-12 place-items-center disabled:opacity-35"><MinusIcon size={16} /></button>
                <span aria-live="polite" className="font-medium">{qty}</span>
                <button type="button" onClick={() => setQty(Math.min(max, qty + 1))} disabled={qty >= max} aria-label="One more" className="grid size-12 place-items-center disabled:opacity-35"><PlusIcon size={16} /></button>
              </div>
            )}
            <button type="button" onClick={() => add()} disabled={pending} className="btn btn-primary min-h-14">{pending ? "Adding" : "Add to bag"}</button>
            <button type="button" onClick={() => add(() => router.push("/checkout"))} disabled={pending} className="btn btn-gold min-h-14">Buy now</button>
          </div>
        </>
      ) : (
        <p className="cut-sm bg-ivory px-4 py-3.5"><strong>Sold out.</strong> Save it to your wishlist, or <a href="/consultation" className="link">ask us to find something similar</a>.</p>
      )}
      <div className="flex flex-wrap gap-x-7 gap-y-1">
        <WishlistButton id={id} name={name} withLabel className="inline-flex min-h-9 items-center gap-1.5 text-[0.95rem] text-soft transition hover:text-ink" />
        <CompareToggle id={id} name={name} />
      </div>

      <dialog ref={guide} aria-labelledby="guide-title" onClick={(e) => { if (e.target === guide.current) guide.current?.close(); }} className="cut-lg w-[min(34rem,calc(100vw-2rem))] bg-white">
        <div className="p-7 md:p-9">
          <div className="flex items-start justify-between gap-4"><h2 id="guide-title" className="h3">Find your ring size</h2><button type="button" onClick={() => guide.current?.close()} aria-label="Close" className="-mt-2 -mr-2 grid size-11 place-items-center"><XIcon size={22} /></button></div>
          <p className="mt-3 text-soft">Wrap a thin strip of paper around your finger, mark where it meets, and measure it in millimetres. Subtract 40 to get your Indian size.</p>
          <table className="mt-5 w-full text-left">
            <thead><tr className="border-b border-line"><th className="py-2 font-medium">Indian size</th><th className="font-medium">Round the finger</th><th className="font-medium">Across the ring</th></tr></thead>
            <tbody>{[8, 10, 12, 14, 16, 18, 20, 22, 24, 26].map((n) => <tr key={n}><td className="py-1">{n}</td><td>{n + 40} mm</td><td>{((n + 40) / Math.PI).toFixed(1)} mm</td></tr>)}</tbody>
          </table>
          <p className="mt-4 text-[0.95rem] text-soft">Charts differ a little between makers. Measure in the evening, when fingers are warmest, and ask us if you are between sizes.</p>
        </div>
      </dialog>
    </div>
  );
}

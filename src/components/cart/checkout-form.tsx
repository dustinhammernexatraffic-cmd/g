"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { checkout } from "@/app/actions/checkout";
import type { CartLine } from "@/lib/cart";
import { INDIAN_STATES } from "@/lib/constants";
import { money, pieceName } from "@/lib/format";
import { quote, type CouponLike } from "@/lib/pricing";
import type { Address } from "@/lib/schema";
import type { StoreSettings } from "@/lib/settings-defaults";
import { FormMessage, submitWith } from "../ui/form";
import { CreditCardIcon, HandCoinsIcon } from "../ui/icons";
import { CouponForm } from "./coupon-form";
import { Totals } from "./totals";
import { variantText } from "./variant-text";

type Props = {
  lines: CartLine[]; coupon: CouponLike | null; couponProblem: string | null; addresses: Address[]; online: "razorpay" | "test" | null;
  user: { name: string; email: string; phone: string | null } | null;
  settings: Pick<StoreSettings, "freeShippingOver" | "shippingStandard" | "shippingRemote" | "codFee" | "codEnabled" | "codLimit">;
};
type Form = Record<"email" | "name" | "phone" | "line1" | "line2" | "city" | "state" | "pincode" | "gstin" | "businessName" | "giftNote" | "note", string>;

const fromAddress = (a?: Address): Partial<Form> => (a ? { name: a.name, phone: a.phone, line1: a.line1, line2: a.line2 ?? "", city: a.city, state: a.state, pincode: a.pincode } : {});

// The form is controlled so the total can follow the chosen state and payment method as they change.
export function CheckoutForm({ lines, coupon, couponProblem, addresses, online, user, settings }: Props) {
  const [state, run, pending] = useActionState(checkout, {});
  const first = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [f, setF] = useState<Form>({ email: user?.email ?? "", name: user?.name ?? "", phone: user?.phone ?? "", line1: "", line2: "", city: "", state: "", pincode: "", gstin: "", businessName: "", giftNote: "", note: "", ...fromAddress(first) });
  const [saved, setSaved] = useState<number | "new">(first?.id ?? "new");
  const [save, setSave] = useState(true);
  const base = useMemo(() => quote(lines, settings, { coupon, state: f.state, cod: true }), [lines, settings, coupon, f.state]);
  const codOk = settings.codEnabled && base.total <= settings.codLimit;
  const [pay, setPay] = useState<"online" | "cod">(online ? "online" : "cod");
  const method = pay === "cod" && !codOk && online ? "online" : pay;
  const q = quote(lines, settings, { coupon, state: f.state, cod: method === "cod" });
  const form = useRef<HTMLFormElement>(null);
  // An error goes away as soon as that field is edited.
  const [edited, setEdited] = useState<{ state: unknown; names: string[] }>({ state, names: [] });
  const errorOf = (name: string) => (edited.state === state && edited.names.includes(name) ? undefined : state.errors?.[name]);
  const change = (name: keyof Form, value: string) => {
    setF({ ...f, [name]: value });
    setEdited({ state, names: [...(edited.state === state ? edited.names : []), name] });
  };

  useEffect(() => {
    if (state.ok === false) (form.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? form.current)?.focus();
  }, [state]);

  const field = (name: keyof Form, label: string, o: React.InputHTMLAttributes<HTMLInputElement> & { hint?: string; optional?: boolean; wide?: boolean } = {}) => {
    const { hint, optional, wide, ...rest } = o;
    const error = errorOf(name);
    return (
      <div className={`field content-start ${wide ? "sm:col-span-2" : ""}`}>
        <label htmlFor={`c-${name}`} className="label">{label}{optional && <span className="font-normal text-soft"> (optional)</span>}</label>
        <input id={`c-${name}`} name={name} value={f[name]} onChange={(e) => change(name, e.target.value)} required={!optional} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `c-${name}-d` : undefined} className="input" {...rest} />
        {(error || hint) && <p id={`c-${name}-d`} className={error ? "error" : "hint"}>{error ?? hint}</p>}
      </div>
    );
  };
  const choice = "cut flex cursor-pointer items-start gap-3.5 border border-navy/25 p-4 transition-colors hover:border-navy has-checked:border-navy has-checked:bg-ivory has-disabled:cursor-not-allowed has-disabled:opacity-60 has-disabled:hover:border-navy/25 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy-500";

  return (
    <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
      <form ref={form} id="checkout" action={run} onSubmit={submitWith(run)} noValidate tabIndex={-1} className="grid gap-12 outline-none">
        <FormMessage state={state} />
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="h3 mb-5">Contact</legend>
          {!user && <p className="-mt-2 text-soft sm:col-span-2">Have an account? <Link href="/login?next=/checkout" className="link">Sign in</Link>. You can also check out as a guest.</p>}
          {field("email", "Email", { type: "email", autoComplete: "email", hint: "Your order details go here" })}
          {field("phone", "Mobile number", { type: "tel", autoComplete: "tel", hint: "For the courier" })}
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="h3 mb-5">Delivery address</legend>
          {addresses.length > 0 && (
            <div role="radiogroup" aria-label="Saved addresses" className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
              {addresses.map((a) => (
                <label key={a.id} className={choice}>
                  <input type="radio" name="savedAddress" checked={saved === a.id} onChange={() => { setSaved(a.id); setF({ ...f, ...fromAddress(a) }); }} className="check" />
                  <span><span className="font-medium">{a.label}</span><span className="block leading-snug text-soft">{a.name}, {a.line1}, {a.city} {a.pincode}</span></span>
                </label>
              ))}
              <label className={choice}><input type="radio" name="savedAddress" checked={saved === "new"} onChange={() => { setSaved("new"); setF({ ...f, line1: "", line2: "", city: "", state: "", pincode: "" }); }} className="check" /><span className="font-medium">A new address</span></label>
            </div>
          )}
          {field("name", "Full name", { autoComplete: "name", wide: true })}
          {field("line1", "Address", { autoComplete: "address-line1", wide: true, hint: "House number, building and street" })}
          {field("line2", "Area or landmark", { autoComplete: "address-line2", wide: true, optional: true })}
          {field("pincode", "PIN code", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 6 })}
          {field("city", "City", { autoComplete: "address-level2" })}
          <div className="field sm:col-span-2">
            <label htmlFor="c-state" className="label">State</label>
            <select id="c-state" name="state" value={f.state} onChange={(e) => change("state", e.target.value)} required aria-invalid={errorOf("state") ? true : undefined} className="input"><option value="" disabled>Choose a state</option>{INDIAN_STATES.map((x) => <option key={x}>{x}</option>)}</select>
            {errorOf("state") && <p className="error">{errorOf("state")}</p>}
          </div>
          {user && saved === "new" && <label className="flex items-center gap-2.5 sm:col-span-2"><input type="checkbox" name="saveAddress" checked={save} onChange={(e) => setSave(e.target.checked)} className="check mt-0!" /> Save this address to my account</label>}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="h3 mb-5">Payment</legend>
          <label className={choice}>
            <input type="radio" name="payment" value="online" disabled={!online} checked={method === "online"} onChange={() => setPay("online")} className="check" />
            <span className="flex-1"><span className="font-medium">UPI, card or net banking</span><span className="block text-soft">{online === "razorpay" ? "You pay on a secure Razorpay window in the next step." : online === "test" ? "Test mode: the next step is a pretend payment and no money moves." : "Online payment is not set up yet."}</span></span>
            <CreditCardIcon size={24} aria-hidden />
          </label>
          <label className={choice}>
            <input type="radio" name="payment" value="cod" disabled={!codOk} checked={method === "cod"} onChange={() => setPay("cod")} className="check" />
            <span className="flex-1"><span className="font-medium">Cash on delivery</span><span className="block text-soft">{!settings.codEnabled ? "Not available at the moment." : codOk ? `${money(settings.codFee)} extra, paid to the courier with your order.` : `Available on orders up to ${money(settings.codLimit)}.`}</span></span>
            <HandCoinsIcon size={24} aria-hidden />
          </label>
        </fieldset>

        <div className="border-t border-line">
          <details className="group border-b border-line" open={Boolean(state.errors?.gstin) || undefined}><summary className="flex min-h-14 list-none items-center justify-between font-medium after:text-2xl after:font-light after:content-['+'] group-open:after:content-['−']">Buying for a business? Add a GSTIN</summary><div className="grid gap-5 pb-6 sm:grid-cols-2">{field("gstin", "GSTIN", { optional: true, maxLength: 15, autoCapitalize: "characters" })}{field("businessName", "Business name", { optional: true, autoComplete: "organization" })}</div></details>
          <details className="group border-b border-line"><summary className="flex min-h-14 list-none items-center justify-between font-medium after:text-2xl after:font-light after:content-['+'] group-open:after:content-['−']">Add a gift note or a message for us</summary><div className="grid gap-5 pb-6">{field("giftNote", "Gift note, up to 300 characters", { optional: true, maxLength: 300, hint: "We write it on a card and put it in the box" })}{field("note", "Message for us", { optional: true, maxLength: 500 })}</div></details>
        </div>
        <div className="lg:hidden"><PlaceButton method={method} total={q.total} pending={pending} /></div>
      </form>

      <aside aria-label="Order summary" className="cut-lg grid gap-6 bg-ivory p-6 max-lg:order-first md:p-8 lg:sticky lg:top-28">
        <h2 className="h3">Your order</h2>
        <ul className="grid max-h-[19rem] gap-4 overflow-y-auto">
          {lines.map((l) => (
            <li key={l.id} className="grid grid-cols-[4rem_1fr_auto] gap-3.5">
              <span className="cut-sm relative aspect-square overflow-hidden bg-ivory-200">{l.image && <Image src={l.image} alt="" fill sizes="4rem" className="object-cover" />}</span>
              <span className="leading-snug"><span className="font-medium">{pieceName(l.name)}</span><span className="block text-[0.95rem] text-soft">{[variantText(l.variant), l.quantity > 1 && `Quantity ${l.quantity}`].filter(Boolean).join(", ")}</span></span>
              <span>{money(l.unitPrice * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <CouponForm applied={q.couponCode} problem={couponProblem} />
        <div aria-live="polite"><Totals q={q} shippingNote={!f.state && q.shipping ? "Choose a state for the final rate" : undefined} /></div>
        {q.total > 20_000_000 && <p className="text-[0.95rem] text-soft">Indian tax rules require a PAN for purchases above ₹2 lakh. We will contact you about it before we ship.</p>}
        <div className="max-lg:hidden"><PlaceButton method={method} total={q.total} pending={pending} /></div>
      </aside>
    </div>
  );
}

function PlaceButton({ method, total, pending }: { method: string; total: number; pending: boolean }) {
  return (
    <>
      <button type="submit" form="checkout" disabled={pending} aria-busy={pending} className="btn btn-primary min-h-14 w-full">{pending ? "Placing your order" : method === "cod" ? "Place order" : `Continue to pay ${money(total)}`}</button>
      <p className="mt-3 text-center text-[0.95rem] text-soft">By ordering you accept our <Link href="/policies/terms" className="link">terms</Link> and <Link href="/policies/returns" className="link">return policy</Link>.</p>
    </>
  );
}

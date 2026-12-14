"use client";

import { useState, useTransition } from "react";
import { deleteAddress, saveAddress } from "@/app/actions/account";
import { INDIAN_STATES } from "@/lib/constants";
import type { Address } from "@/lib/schema";
import { ActionForm, Field, Submit } from "./ui/form";
import { toast } from "./ui/toast";

export function AddressBook({ list, name, phone }: { list: Address[]; name: string; phone: string }) {
  const [editing, setEditing] = useState<number | "new" | null>(list.length ? null : "new");
  const [pending, start] = useTransition();
  const a = typeof editing === "number" ? list.find((x) => x.id === editing) : undefined;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="h2">Addresses</h2>
        {editing === null && <button type="button" onClick={() => setEditing("new")} className="btn btn-primary">Add an address</button>}
      </div>
      {editing !== null && (
        <div className="cut-lg mt-6 bg-ivory p-6 md:p-8">
          <h3 className="h3 mb-5">{a ? "Edit address" : "New address"}</h3>
          <ActionForm key={editing} action={saveAddress} onOk={() => { setEditing(null); toast("Address saved"); }} className="grid gap-5 sm:grid-cols-2">
            {a && <input type="hidden" name="id" value={a.id} />}
            <Field name="label" label="Label" defaultValue={a?.label ?? "Home"} hint="For example Home or Office." className="sm:col-span-2" />
            <Field name="name" label="Full name" defaultValue={a?.name ?? name} autoComplete="name" />
            <Field name="phone" label="Mobile number" type="tel" defaultValue={a?.phone ?? phone} autoComplete="tel" />
            <Field name="line1" label="House number and street" defaultValue={a?.line1} autoComplete="address-line1" className="sm:col-span-2" />
            <Field name="line2" label="Area or landmark" defaultValue={a?.line2} autoComplete="address-line2" optional className="sm:col-span-2" />
            <Field name="city" label="City" defaultValue={a?.city} autoComplete="address-level2" />
            <Field name="pincode" label="PIN code" inputMode="numeric" maxLength={6} defaultValue={a?.pincode} autoComplete="postal-code" />
            <Field name="state" label="State" options={INDIAN_STATES} defaultValue={a?.state} className="sm:col-span-2" />
            <label className="flex items-center gap-2.5 sm:col-span-2"><input type="checkbox" name="isDefault" value="1" defaultChecked={a?.isDefault} className="check mt-0!" /> Use as my main address</label>
            <div className="flex flex-wrap gap-3 sm:col-span-2"><Submit busy="Saving">Save address</Submit>{list.length > 0 && <button type="button" onClick={() => setEditing(null)} className="btn btn-line">Cancel</button>}</div>
          </ActionForm>
        </div>
      )}
      <ul className="mt-6 grid gap-5 sm:grid-cols-2">
        {list.map((x) => (
          <li key={x.id} className="cut flex flex-col border border-line p-5">
            <p className="font-medium">{x.label}{x.isDefault && <span className="font-normal text-emerald"> (main)</span>}</p>
            <p className="mt-1 grow text-soft">{x.name}<br />{x.line1}{x.line2 && `, ${x.line2}`}<br />{x.city}, {x.state} {x.pincode}<br />{x.phone}</p>
            <p className="mt-4 flex gap-5"><button type="button" onClick={() => setEditing(x.id)} className="link">Edit</button><button type="button" disabled={pending} onClick={() => { if (confirm("Delete this address?")) start(async () => { await deleteAddress(x.id); toast("Address deleted"); }); }} className="link text-danger">Delete</button></p>
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import { useActionState } from "react";
import { subscribe } from "@/app/actions/forms";
import { FormMessage, Honeypot } from "@/components/ui/form";

export function Newsletter() {
  const [state, run, pending] = useActionState(subscribe, {});
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={run} noValidate className="w-full">
      <label htmlFor="news-email" className="label">Your email</label>
      <div className="mt-1.5 flex gap-2 max-xs:flex-col">
        <input id="news-email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={state.message ? true : undefined} aria-describedby="news-note" className="input" />
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Please wait" : "Sign up"}</button>
      </div>
      <Honeypot />
      <p id="news-note" role={state.message ? "alert" : undefined} className={`mt-2 ${state.message ? "error" : "hint"}`}>{state.message ?? "About one email a fortnight. You can stop at any time."}</p>
    </form>
  );
}

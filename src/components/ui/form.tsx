"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/form";
import { CheckCircleIcon, EyeIcon, WarningCircleIcon } from "./icons";
import { toast } from "./toast";

const Ctx = createContext<FormState & { pending?: boolean }>({});
type Action = (state: FormState, form: FormData) => Promise<FormState>;

// React empties a form after its action runs, even when there was a mistake in it.
// Sending it this way keeps everything in place. Without JavaScript the plain form still works.
export const submitWith = (run: (form: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  if (e.defaultPrevented) return;
  e.preventDefault();
  const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
  startTransition(() => run(data));
};

// Wraps a server action: shows its message, marks bad fields and keeps what was typed.
// With `done`, a successful submit swaps the form for a thank-you message. With `reset`, it empties the form.
export function ActionForm({ action, children, className = "grid gap-5", done, reset, onOk }: { action: Action; children: React.ReactNode; className?: string; done?: boolean; reset?: boolean; onOk?: () => void }) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      if (reset) ref.current?.reset();
      onOk?.();
    }
    else if (state.errors) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    // On long forms the message can be off screen, so say it in a toast as well.
    const box = ref.current?.querySelector("[data-form-message]")?.getBoundingClientRect();
    if (state.message && box && (box.bottom < 0 || box.top > innerHeight)) toast(state.message, { bad: !state.ok });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (done && state.ok) return <FormMessage state={state} />;
  return (
    <form ref={ref} action={run} onSubmit={submitWith(run)} noValidate className={className}>
      <Ctx value={{ ...state, pending }}>
        <FormMessage state={state} />
        {children}
      </Ctx>
    </form>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p data-form-message role={state.ok ? "status" : "alert"} className={`cut-sm flex items-start gap-2.5 px-4 py-3 ${state.ok ? "bg-emerald-50 text-emerald-700" : "bg-danger-50 text-danger"}`}>
      {state.ok ? <CheckCircleIcon size={22} className="mt-0.5 shrink-0" /> : <WarningCircleIcon size={22} className="mt-0.5 shrink-0" />}
      <span>{state.message}</span>
    </p>
  );
}

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  optional?: boolean;
  options?: readonly (string | { value: string; label: string })[];
  placeholder?: string;
  as?: "input" | "textarea" | "select";
  className?: string;
  defaultValue?: string | number | null;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "defaultValue" | "name" | "className">;

export function Field({ name, label, hint, optional, options, as = options ? "select" : "input", className = "", defaultValue, placeholder, type = "text", ...rest }: FieldProps) {
  const state = useContext(Ctx);
  const id = useId();
  const [shown, setShown] = useState(false);
  const error = state.errors?.[name];
  const value = state.values?.[name] ?? defaultValue ?? "";
  const common = { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-d` : undefined, required: !optional, className: "input" };

  return (
    <div className={`field content-start ${className}`}>
      <label htmlFor={id} className="label">
        {label}
        {optional && <span className="font-normal text-soft"> (optional)</span>}
      </label>
      {as === "textarea" ? (
        <textarea {...common} defaultValue={value} placeholder={placeholder} maxLength={rest.maxLength} rows={Number(rest.size) || 5} />
      ) : as === "select" ? (
        // The key makes React rebuild the list after a submit, so the choice is kept.
        <select key={String(value)} {...common} defaultValue={value} onChange={rest.onChange as unknown as React.ChangeEventHandler<HTMLSelectElement>}>
          <option value="" disabled={!optional}>{placeholder ?? "Choose one"}</option>
          {options!.map((o) => (typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
      ) : type === "password" ? (
        <span className="relative">
          <input {...rest} {...common} type={shown ? "text" : "password"} className="input pr-12" />
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-soft hover:text-ink"><EyeIcon size={20} /></button>
        </span>
      ) : (
        <input {...rest} {...common} type={type} defaultValue={value} placeholder={placeholder} />
      )}
      {(error || hint) && <p id={`${id}-d`} className={error ? "error" : "hint"}>{error ?? hint}</p>}
    </div>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = useContext(Ctx).errors?.[name];
  return error ? <p className="error">{error}</p> : null;
}

export function Submit({ children, className = "btn btn-primary", busy = "Please wait", confirm }: { children: React.ReactNode; className?: string; busy?: string; confirm?: string }) {
  const status = useFormStatus();
  const pending = useContext(Ctx).pending || status.pending;
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={className} onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}>
      {pending ? busy : children}
    </button>
  );
}

// People never see this field. Simple bots fill it in, and the server then ignores the message.
export const Honeypot = () => (
  <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>
);

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircleIcon, WarningCircleIcon, XIcon } from "./icons";

type Note = { id: number; message: string; bad?: boolean; href?: string; cta?: string };
const EVENT = "store:toast";

export const toast = (message: string, o: Omit<Note, "id" | "message"> = {}) => window.dispatchEvent(new CustomEvent(EVENT, { detail: { message, ...o } }));

export function Toaster() {
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    const show = (e: Event) => setNote({ id: Date.now(), ...(e as CustomEvent).detail });
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(t);
  }, [note]);

  return (
    <div aria-live="polite" role="status" className="no-print pointer-events-none fixed inset-x-4 bottom-5 z-[70] flex justify-center">
      {note && (
        <div key={note.id} className="cut on-dark pointer-events-auto flex max-w-xl items-center gap-3 bg-navy py-3 pr-2 pl-4 text-white shadow-[0_18px_50px_-12px_rgb(9_18_48/0.6)] [animation:toast_.35s_var(--ease-out)]">
          {note.bad ? <WarningCircleIcon size={22} className="shrink-0 text-champagne" /> : <CheckCircleIcon size={22} className="shrink-0 text-champagne" />}
          <span>{note.message}</span>
          {note.href && <Link href={note.href} onClick={() => setNote(null)} className="link shrink-0 font-medium">{note.cta}</Link>}
          <button type="button" onClick={() => setNote(null)} aria-label="Close message" className="grid size-9 shrink-0 place-items-center"><XIcon size={18} /></button>
        </div>
      )}
    </div>
  );
}

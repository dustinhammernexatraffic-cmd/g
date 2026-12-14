"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export type Question = { key: string; label: string; options: { value: string; label: string }[] };

// Answers go into the address bar and the server sends back matching pieces.
export function FinderForm({ questions }: { questions: Question[] }) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const [pending, start] = useTransition();
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (p.get(k) === v) p.delete(k);
    else p.set(k, v);
    start(() => router.replace(`${path}?${p}`, { scroll: false }));
  };
  return (
    <div className={`grid gap-8 transition-opacity ${pending ? "opacity-60" : ""}`}>
      {questions.map((q) => (
        <fieldset key={q.key}>
          <legend className="font-display text-[1.35rem]">{q.label}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {q.options.map((o) => (
              <button key={o.value} type="button" aria-pressed={params.get(q.key) === o.value} onClick={() => set(q.key, o.value)} className="cut-sm min-h-11 border border-navy/25 bg-white px-4 text-left transition-colors hover:border-navy aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white">{o.label}</button>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

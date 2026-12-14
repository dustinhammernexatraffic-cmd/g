"use client";

import { useId, useRef, useState } from "react";

export function Tabs({ label, tabs }: { label: string; tabs: { label: string; content: React.ReactNode }[] }) {
  const [on, setOn] = useState(0);
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const n = (on + d + tabs.length) % tabs.length;
    setOn(n);
    refs.current[n]?.focus();
  };
  return (
    <>
      <div role="tablist" aria-label={label} onKeyDown={key} className="no-bar mb-9 flex gap-7 overflow-x-auto border-b border-line md:mb-11">
        {tabs.map((t, i) => (
          <button
            key={t.label} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${id}t${i}`} aria-controls={`${id}p${i}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)}
            className={`-mb-px min-h-12 border-b-2 text-lg whitespace-nowrap transition-colors ${i === on ? "border-navy text-ink" : "border-transparent text-soft hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => <div key={t.label} role="tabpanel" id={`${id}p${i}`} aria-labelledby={`${id}t${i}`} hidden={i !== on} className="enter">{t.content}</div>)}
    </>
  );
}

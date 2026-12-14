"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { WhatsappLogoIcon, XIcon } from "./ui/icons";

export function WhatsApp({ number, brand }: { number: string; brand: string }) {
  const [open, setOpen] = useState(false);
  const paying = usePathname().startsWith("/checkout");
  const digits = number.replace(/\D/g, "");
  const start = () => {
    const page = document.title.split(" | ")[0];
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(`Hello ${brand}, I have a question about: ${page}\n${location.origin}${location.pathname}`)}`, "_blank", "noopener");
  };
  return (
    <div className={`no-print fixed right-4 bottom-4 z-30 flex flex-col items-end gap-3 md:right-6 md:bottom-6 ${paying ? "max-md:hidden" : ""}`}>
      {open && (
        <div className="cut w-[min(19rem,calc(100vw-2rem))] border border-line bg-white p-5 shadow-[0_24px_60px_-20px_rgb(9_18_48/0.45)] [animation:toast_.3s_var(--ease-out)]">
          <div className="flex items-start justify-between gap-3">
            <p className="font-display text-xl leading-tight">Chat with us</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="-mt-2 -mr-2 grid size-10 place-items-center"><XIcon size={18} /></button>
          </div>
          {digits ? (
            <>
              <p className="mt-1 text-soft">Ask about a stone, a size or an order. We reply during store hours.</p>
              <button type="button" onClick={start} className="btn btn-emerald mt-4 w-full"><WhatsappLogoIcon size={20} /> Open WhatsApp</button>
            </>
          ) : (
            <>
              <p className="mt-1 text-soft">WhatsApp is not connected yet. The store owner can add a number in Admin, under Settings.</p>
              <Link href="/contact" className="btn btn-primary mt-4 w-full" onClick={() => setOpen(false)}>Send a message</Link>
            </>
          )}
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Chat on WhatsApp" className="cut grid size-14 place-items-center bg-emerald text-white shadow-[0_14px_34px_-10px_rgb(8_72_54/0.7)] transition hover:bg-emerald-700 active:scale-95">
        <WhatsappLogoIcon size={28} />
      </button>
    </div>
  );
}

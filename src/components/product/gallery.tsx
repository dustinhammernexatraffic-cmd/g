"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon, MagnifyingGlassPlusIcon, XIcon } from "../ui/icons";

export function Gallery({ images }: { images: { url: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  const [big, setBig] = useState(false);
  const stage = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const img = images[i];
  if (!img) return <div className="cut-lg aspect-square bg-ivory-200" />;

  // The zoom follows the pointer. CSS variables keep React out of the pointer loop.
  const follow = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty("--y", `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  const step = (d: number) => { setBig(false); setI((x) => (x + d + images.length) % images.length); };
  const arrow = "cut-sm absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center bg-white/90 text-navy hover:bg-white";

  return (
    <div className="grid gap-3 md:gap-4">
      <button
        ref={stage} type="button" onPointerMove={follow} onClick={() => { setBig(false); dialog.current?.showModal(); }} aria-label={`Open a larger view of ${img.alt}`}
        className="cut-lg group relative block aspect-square w-full cursor-zoom-in overflow-hidden bg-ivory-200"
      >
        <Image key={img.url} src={img.url} alt={img.alt} fill priority quality={85} sizes="(min-width: 1024px) 46rem, 100vw" className="enter origin-[var(--x,50%)_var(--y,50%)] object-cover transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:scale-[1.9]" />
        <span aria-hidden className="cut-sm absolute right-4 bottom-4 grid size-11 place-items-center bg-white/85 transition-opacity group-hover:opacity-0"><MagnifyingGlassPlusIcon size={20} /></span>
      </button>
      {images.length > 1 && (
        <ul className="flex gap-3 md:gap-4">
          {images.map((x, n) => (
            <li key={x.url}><button type="button" onClick={() => setI(n)} aria-label={`Picture ${n + 1} of ${images.length}`} aria-current={n === i} className={`cut relative block size-18 overflow-hidden bg-ivory-200 transition-opacity md:size-24 ${n === i ? "border-2 border-navy" : "opacity-70 hover:opacity-100"}`}><Image src={x.url} alt="" fill sizes="96px" className="object-cover" /></button></li>
          ))}
        </ul>
      )}
      <dialog ref={dialog} aria-label="Picture viewer" onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }} className="h-dvh w-screen bg-white">
        <div className="relative h-full w-full overflow-auto" onPointerMove={(e) => big && e.pointerType === "mouse" && e.currentTarget.scrollTo({ left: (e.clientX / innerWidth) * (e.currentTarget.scrollWidth - innerWidth), top: (e.clientY / innerHeight) * (e.currentTarget.scrollHeight - innerHeight) })}>
          <button type="button" onClick={() => setBig(!big)} aria-label={big ? "Zoom out" : "Zoom in"} className={`relative block ${big ? "size-[max(220vmin,110vw)] cursor-zoom-out" : "size-full cursor-zoom-in"}`}>
            <Image src={img.url} alt={img.alt} fill quality={85} sizes="(min-width: 1024px) 1600px, 220vw" className={big ? "object-cover" : "object-contain"} />
          </button>
        </div>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="cut-sm absolute top-4 right-4 grid size-12 place-items-center bg-navy text-white"><XIcon size={22} /></button>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className={`${arrow} left-4`}><CaretLeftIcon size={22} /></button>
            <button type="button" onClick={() => step(1)} aria-label="Next picture" className={`${arrow} right-4`}><CaretRightIcon size={22} /></button>
          </>
        )}
      </dialog>
    </div>
  );
}

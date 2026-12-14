"use client";

import Image from "next/image";
import { useState } from "react";
import { UploadField } from "../upload-field";
import { ArrowLeftIcon, ArrowRightIcon, TrashIcon } from "../ui/icons";

type Img = { id: number; url: string; alt: string };

export function ImagesEditor({ start }: { start: Img[] }) {
  const [list, setList] = useState(start);
  const move = (i: number, by: number) => { const next = [...list]; [next[i], next[i + by]] = [next[i + by], next[i]]; setList(next); };
  const icon = "grid size-10 place-items-center hover:bg-ivory-200 disabled:opacity-30";
  return (
    <div className="grid gap-5">
      <input type="hidden" name="images" value={JSON.stringify(list.map(({ id, alt }) => ({ id, alt })))} />
      {list.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((x, i) => (
            <li key={x.id} className="cut overflow-hidden border border-line">
              <div className="relative aspect-square bg-ivory-200"><Image src={x.url} alt={x.alt} fill sizes="16rem" className="object-cover" /></div>
              <div className="flex items-center justify-between border-b border-line"><span className="pl-3 text-[0.95rem] text-soft">{i === 0 ? "Main" : `No. ${i + 1}`}</span><span className="flex">
                <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className={icon}><ArrowLeftIcon size={18} /></button>
                <button type="button" aria-label="Move later" disabled={i === list.length - 1} onClick={() => move(i, 1)} className={icon}><ArrowRightIcon size={18} /></button>
                <button type="button" aria-label="Remove picture" onClick={() => setList(list.filter((y) => y.id !== x.id))} className={`${icon} hover:text-danger`}><TrashIcon size={18} /></button>
              </span></div>
              <label className="block p-3"><span className="label">What it shows</span><input value={x.alt} maxLength={200} onChange={(e) => setList(list.map((y) => (y.id === x.id ? { ...y, alt: e.target.value } : y)))} className="input mt-1" /></label>
            </li>
          ))}
        </ul>
      )}
      <UploadField name="newImages" label="Add pictures" accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WebP, 10 MB in total. Square pictures work best." />
    </div>
  );
}

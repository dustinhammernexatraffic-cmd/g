"use client";

import { useId, useState } from "react";
import { FieldError } from "./ui/form";
import { UploadSimpleIcon } from "./ui/icons";

export function UploadField({ className = "", name = "files", label = "Upload your design", accept = "image/jpeg,image/png,image/webp,application/pdf", hint = "Up to 4 files: JPG, PNG, WebP or PDF, 10 MB in total.", multiple = true, optional = true }) {
  const id = useId();
  const [names, setNames] = useState<string[]>([]);
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id} className="label">{label}{optional && <span className="font-normal text-soft"> (optional)</span>}</label>
      <div className="cut relative grid place-items-center border border-dashed border-navy/40 bg-ivory px-5 py-8 text-center transition-colors focus-within:border-navy hover:border-navy has-[input:hover]:bg-ivory-200">
        <UploadSimpleIcon size={28} aria-hidden />
        <p className="mt-2 font-medium">{names.length ? names.join(", ") : "Choose files or drop them here"}</p>
        <p id={`${id}-h`} className="hint">{hint}</p>
        <input id={id} name={name} type="file" multiple={multiple} accept={accept} aria-describedby={`${id}-h`} onChange={(e) => setNames([...(e.target.files ?? [])].map((f) => f.name))} className="absolute inset-0 size-full cursor-pointer opacity-0" />
      </div>
      <FieldError name={name} />
    </div>
  );
}

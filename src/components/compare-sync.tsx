"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Card } from "@/lib/catalog";
import { clearCompare, toggleCompare, useCompare } from "./local-lists";
import { Empty } from "./ui/bits";
import { XIcon } from "./ui/icons";

// The chosen ids live in this browser. They are copied into the address so the server can build the table.
export function CompareSync({ cards, table }: { cards: Card[]; table: { label: string; values: string[] }[] }) {
  const ids = useCompare().join(",");
  const router = useRouter();
  const shown = useSearchParams().get("ids") ?? "";
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    if (ids !== shown) router.replace(ids ? `/compare?ids=${ids}` : "/compare", { scroll: false });
  }, [ids, shown, router]);

  if (!ready || (ids && !cards.length && ids !== shown)) return <div className="h-96 animate-pulse bg-ivory cut-lg" aria-label="Loading" />;
  if (!cards.length) return <Empty title="Nothing to compare yet" text="Choose Compare under any piece in the shop, and it will show up here." href="/shop" cta="Browse the shop" />;
  return (
    <>
      <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <table className="w-full min-w-[44rem] table-fixed border-collapse text-left">
          <thead>
            <tr>
              <td className="w-40 lg:w-52" />
              {cards.map((p) => (
                <th key={p.id} scope="col" className="px-3 pb-6 align-top font-medium">
                  <span className="cut relative block aspect-square overflow-hidden bg-ivory-200">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="20rem" className="object-cover" />}</span>
                  <Link href={`/product/${p.slug}`} className="mt-3 block leading-snug hover:underline hover:underline-offset-4">{p.name}</Link>
                  <button type="button" onClick={() => toggleCompare(p.id)} className="mt-1.5 inline-flex min-h-9 items-center gap-1.5 font-normal text-soft hover:text-ink"><XIcon size={15} /> Remove<span className="sr-only"> {p.name}</span></button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((r) => {
              const differs = new Set(r.values).size > 1;
              return (
                <tr key={r.label} className="odd:bg-ivory">
                  <th scope="row" className="px-3 py-3 align-top font-normal text-soft">{r.label}</th>
                  {r.values.map((v, i) => <td key={i} className={`px-3 py-3 align-top ${differs ? "font-semibold" : ""}`}>{v || <span className="text-soft">Not listed</span>}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button type="button" onClick={clearCompare} className="btn btn-line mt-8">Clear all</button>
    </>
  );
}

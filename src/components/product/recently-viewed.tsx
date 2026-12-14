"use client";

import { useEffect, useState } from "react";
import type { Card } from "@/lib/catalog";
import { addRecent, useRecent } from "../local-lists";
import { ProductGrid } from "../product-card";

// Remembers the current product, and shows the ones seen before it.
export function RecentlyViewed({ current }: { current?: number }) {
  const ids = useRecent().filter((id) => id !== current).slice(0, 4).join(",");
  const [items, setItems] = useState<Card[]>([]);

  useEffect(() => { if (current) addRecent(current); }, [current]);
  useEffect(() => {
    if (!ids) return setItems([]);
    const stop = new AbortController();
    fetch(`/api/products?ids=${ids}`, { signal: stop.signal }).then((r) => (r.ok ? r.json() : [])).then(setItems).catch(() => {});
    return () => stop.abort();
  }, [ids]);

  if (!items.length) return null;
  return (
    <section className="wrap pb-16 md:pb-24">
      <h2 className="h3 mb-7">Recently viewed</h2>
      <ProductGrid items={items} className="grid-cols-2 lg:grid-cols-4" />
    </section>
  );
}

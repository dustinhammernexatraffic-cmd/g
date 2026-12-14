import { NextResponse } from "next/server";
import { browse, getCategories } from "@/lib/catalog";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ products: [], categories: [], total: 0 });
  const [found, cats] = await Promise.all([browse({ search: q }, {}), getCategories()]);
  const needle = q.toLowerCase();
  const categories = cats
    .filter((c) => c.visible && `${c.name} ${c.localName ?? ""}`.toLowerCase().includes(needle))
    .slice(0, 5)
    .map((c) => {
      const parent = cats.find((x) => x.id === c.parentId);
      return { label: c.name, href: parent ? `/shop/${parent.slug}/${c.slug}` : `/shop/${c.slug}` };
    });
  return NextResponse.json({
    products: found.items.slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, price: p.price, image: p.images[0]?.url ?? null })),
    categories: categories.filter((c, i) => categories.findIndex((x) => x.label === c.label) === i),
    total: found.total,
  });
}

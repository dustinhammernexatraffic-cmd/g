import "server-only";
import { and, asc, avg, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "./db";
import { categories, productCategories, productImages, products, reviews, type Category, type Product } from "./schema";

export type Card = {
  id: number; slug: string; name: string; price: number; comparePrice: number | null; stock: number; kind: Product["kind"];
  gemstone: string | null; shape: string | null; carat: number | null; grams: number | null; metal: string | null; purity: string | null;
  certified: boolean; creation: string | null; hasOptions: boolean; images: { url: string; alt: string }[]; rating: number; reviewCount: number; isNew: boolean;
};

const NEW_DAYS = 60;
const active = eq(products.status, "active");

// ---------- categories
export const getCategories = cache(async () => db.select().from(categories).orderBy(asc(categories.sort), asc(categories.id)));
export const getCategoryTree = cache(async () => {
  const all = (await getCategories()).filter((c) => c.visible);
  return all.filter((c) => !c.parentId).map((c) => ({ ...c, children: all.filter((x) => x.parentId === c.id) }));
});
export type CategoryNode = Awaited<ReturnType<typeof getCategoryTree>>[number];
export const categoryHref = (c: Pick<Category, "slug">, parent?: Pick<Category, "slug"> | null) => (parent ? `/shop/${parent.slug}/${c.slug}` : `/shop/${c.slug}`);

// Find a sub-category link by its slug, whatever its parent is.
export async function subHref(slug: string) {
  const all = await getCategories();
  const c = all.find((x) => x.slug === slug && x.parentId);
  const p = c && all.find((x) => x.id === c.parentId);
  return c && p ? categoryHref(c, p) : "/shop/gemstones";
}

// ---------- collections that are not categories
export const COLLECTIONS: Record<string, { title: string; text: string; match: (p: Product) => boolean; defaultSort?: string; belief?: boolean }> = {
  gemstones: { title: "Gemstones", text: "Loose precious and semi-precious stones, each listed with its weight, treatment and certificate status.", match: (p) => p.kind === "gemstone" },
  jewellery: { title: "Jewellery", text: "Rings, necklaces, earrings and bracelets in gold, silver and platinum-toned settings.", match: (p) => p.kind === "jewellery" },
  "new-arrivals": { title: "New arrivals", text: "The latest stones and pieces, newest first.", match: () => true, defaultSort: "newest" },
  bestsellers: { title: "Bestsellers", text: "The pieces our customers order most.", match: (p) => p.bestseller, defaultSort: "bestselling" },
  certified: { title: "Certified natural gemstones", text: "Natural stones that come with a report from a gem laboratory.", match: (p) => p.certified && p.creation === "Natural" && p.kind === "gemstone" },
  astrology: { title: "Astrology collection", text: "Stones and settings traditionally chosen for the nine grahas.", match: (p) => Boolean(p.planet), belief: true },
  healing: { title: "Healing stones collection", text: "Crystals, malas and bead bracelets traditionally used for meditation and intention setting.", match: (p) => p.tags.includes("healing"), belief: true },
  offers: { title: "Offers", text: "Pieces with a reduced price right now.", match: (p) => Boolean(p.comparePrice && p.comparePrice > p.price) },
};

// ---------- filters
export const FACETS = [
  { key: "stone", label: "Gemstone", get: (p: Product) => p.gemstone },
  { key: "type", label: "Jewellery type", get: (p: Product) => p.jewelleryType },
  { key: "metal", label: "Metal", get: (p: Product) => p.metal },
  { key: "colour", label: "Colour", get: (p: Product) => p.colour },
  { key: "shape", label: "Shape", get: (p: Product) => p.shape },
  { key: "origin", label: "Origin", get: (p: Product) => p.origin },
  { key: "creation", label: "Natural or lab-grown", get: (p: Product) => p.creation },
  { key: "certified", label: "Certification", get: (p: Product) => (p.kind === "jewellery" && !p.gemstone ? null : p.certified ? "Certified" : "Not certified") },
] as const;

export const SORTS = [
  { key: "popular", label: "Most popular" },
  { key: "newest", label: "New arrivals" },
  { key: "bestselling", label: "Bestsellers" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
] as const;

export type Query = Record<string, string | string[] | undefined>;
export const listOf = (v: string | string[] | undefined) => (v == null ? [] : (Array.isArray(v) ? v : [v]).flatMap((x) => x.split("|")).filter(Boolean));
const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return v != null && v !== "" && Number.isFinite(n) && n >= 0 ? n : null;
};

export const PAGE_SIZE = 24;

// Filtering runs in memory over the products in scope. That keeps the facet counts exact and is
// fast for catalogues up to a few thousand products.
export async function browse(scope: { categoryIds?: number[]; collection?: string; search?: string }, q: Query) {
  let rows: Product[];
  if (scope.categoryIds) {
    const ids = await db.selectDistinct({ id: productCategories.productId }).from(productCategories).where(inArray(productCategories.categoryId, scope.categoryIds));
    rows = ids.length ? await db.select().from(products).where(and(active, inArray(products.id, ids.map((i) => i.id)))) : [];
  } else rows = await db.select().from(products).where(active);
  if (scope.collection) rows = rows.filter(COLLECTIONS[scope.collection].match);
  let relevance: Map<number, number> | null = null;
  if (scope.search) {
    relevance = await searchScores(rows, scope.search);
    rows = rows.filter((p) => relevance!.has(p.id));
  }

  const min = num(q.min), max = num(q.max), cmin = num(q.cmin), cmax = num(q.cmax);
  const inStock = q.stock === "1";
  const chosen = FACETS.map((f) => ({ ...f, values: listOf(q[f.key]) }));
  const ranges = (p: Product) =>
    (min == null || p.price >= min * 100) && (max == null || p.price <= max * 100) &&
    (cmin == null || (p.carat ?? -1) >= cmin) && (cmax == null || (p.carat != null && p.carat <= cmax)) && (!inStock || p.stock > 0);
  const passes = (p: Product, skip?: string) => ranges(p) && chosen.every((f) => f.key === skip || !f.values.length || f.values.includes(f.get(p) ?? ""));

  const facets = chosen
    .map((f) => {
      const counts = new Map<string, number>();
      for (const p of rows) {
        const v = f.get(p);
        if (v) counts.set(v, (counts.get(v) ?? 0) + (passes(p, f.key) ? 1 : 0));
      }
      return { key: f.key, label: f.label, values: [...counts].map(([value, n]) => ({ value, n, on: f.values.includes(value) })).sort((a, b) => a.value.localeCompare(b.value)) };
    })
    .filter((f) => f.values.length > 1 || f.values.some((v) => v.on));

  const filtered = rows.filter((p) => passes(p));
  const stats = await ratingStats(filtered.map((p) => p.id));
  const sort = (typeof q.sort === "string" && SORTS.some((s) => s.key === q.sort) ? q.sort : null) ?? (scope.collection && COLLECTIONS[scope.collection].defaultSort) ?? "popular";
  const pop = (p: Product) => p.sold * 2 + (stats.get(p.id)?.n ?? 0) * 3 + (p.featured ? 8 : 0);
  const by: Record<string, (a: Product, b: Product) => number> = {
    popular: (a, b) => pop(b) - pop(a),
    newest: (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    bestselling: (a, b) => Number(b.bestseller) - Number(a.bestseller) || b.sold - a.sold,
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
  };
  const inStockFirst = (a: Product, b: Product) => Number(b.stock > 0) - Number(a.stock > 0);
  filtered.sort((a, b) => inStockFirst(a, b) || (relevance && !q.sort ? relevance.get(b.id)! - relevance.get(a.id)! : 0) || by[sort](a, b) || a.id - b.id);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(num(q.page) ?? 1)));
  const prices = rows.map((p) => p.price / 100);
  const carats = rows.flatMap((p) => (p.carat ? [p.carat] : []));
  return {
    items: await toCards(filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)),
    total: filtered.length, inScope: rows.length, page, pages, sort, facets,
    priceRange: prices.length ? [Math.floor(Math.min(...prices)), Math.ceil(Math.max(...prices))] : [0, 0],
    caratRange: carats.length > 1 ? [Math.min(...carats), Math.max(...carats)] : null,
    activeCount: chosen.reduce((n, f) => n + f.values.length, 0) + Number(min != null || max != null) + Number(cmin != null || cmax != null) + Number(inStock),
  };
}

async function searchScores(rows: Product[], raw: string) {
  const terms = raw.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  const cats = new Map((await getCategories()).map((c) => [c.id, `${c.name} ${c.localName ?? ""}`.toLowerCase()]));
  const scores = new Map<number, number>();
  for (const p of rows) {
    const fields: [string, number][] = [
      [p.name.toLowerCase(), 6], [`${p.gemstone ?? ""} ${cats.get(p.categoryId) ?? ""}`.toLowerCase(), 5], [p.sku.toLowerCase(), 5],
      [`${p.metal ?? ""} ${p.jewelleryType ?? ""} ${p.colour ?? ""} ${p.shape ?? ""} ${p.planet ?? ""} ${p.tags.join(" ")}`.toLowerCase(), 3], [p.summary.toLowerCase(), 1],
    ];
    let total = 0;
    const all = terms.every((t) => {
      const stem = t.length > 3 ? t.replace(/(ies|es|s)$/, "") : t;
      const best = Math.max(0, ...fields.map(([text, w]) => (text.includes(stem) ? w : 0)));
      total += best;
      return best > 0;
    });
    if (all && terms.length) scores.set(p.id, total);
  }
  return scores;
}

// ---------- cards
async function ratingStats(ids: number[]) {
  const map = new Map<number, { n: number; avg: number }>();
  if (!ids.length) return map;
  const rows = await db
    .select({ id: reviews.productId, n: count(), avg: avg(reviews.rating) })
    .from(reviews)
    .where(and(eq(reviews.status, "approved"), inArray(reviews.productId, ids)))
    .groupBy(reviews.productId);
  for (const r of rows) map.set(r.id, { n: r.n, avg: Number(r.avg) });
  return map;
}

export async function toCards(list: Product[]): Promise<Card[]> {
  const ids = list.map((p) => p.id);
  const [imgs, stats] = await Promise.all([
    ids.length ? db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.sort), asc(productImages.id)) : [],
    ratingStats(ids),
  ]);
  return list.map((p) => ({
    id: p.id, slug: p.slug, name: p.name, price: p.price, comparePrice: p.comparePrice, stock: p.stock, kind: p.kind, gemstone: p.gemstone, shape: p.shape,
    carat: p.carat, grams: p.grams, metal: p.metal, purity: p.purity, certified: p.certified, creation: p.creation, hasOptions: p.options.length > 0,
    images: imgs.filter((i) => i.productId === p.id).slice(0, 2).map((i) => ({ url: i.url, alt: i.alt || p.name })),
    rating: stats.get(p.id)?.avg ?? 0, reviewCount: stats.get(p.id)?.n ?? 0,
    isNew: Date.now() - p.createdAt.getTime() < NEW_DAYS * 86_400_000,
  }));
}

export async function pick(where: { collection?: string; kind?: Product["kind"]; featured?: boolean }, limit: number, sort: "newest" | "sold" = "sold") {
  const rows = await db
    .select().from(products)
    .where(and(active, where.kind ? eq(products.kind, where.kind) : undefined, where.featured ? eq(products.featured, true) : undefined, sql`${products.stock} > 0`))
    .orderBy(sort === "newest" ? desc(products.createdAt) : desc(products.sold));
  return toCards((where.collection ? rows.filter(COLLECTIONS[where.collection].match) : rows).slice(0, limit));
}

export async function cardsByIds(ids: number[]) {
  if (!ids.length) return [];
  const rows = await db.select().from(products).where(and(active, inArray(products.id, ids)));
  const cards = await toCards(rows);
  return ids.flatMap((id) => cards.find((c) => c.id === id) ?? []);
}

export async function productsByIds(ids: number[]) {
  if (!ids.length) return [];
  const rows = await db.select().from(products).where(and(active, inArray(products.id, ids)));
  return ids.flatMap((id) => rows.find((r) => r.id === id) ?? []);
}

// ---------- product page
export const getProduct = cache(async (slug: string) => {
  const [p] = await db.select().from(products).where(and(eq(products.slug, slug), active)).limit(1);
  if (!p) return null;
  const [images, revs, cats] = await Promise.all([
    db.select().from(productImages).where(eq(productImages.productId, p.id)).orderBy(asc(productImages.sort), asc(productImages.id)),
    db.select().from(reviews).where(and(eq(reviews.productId, p.id), eq(reviews.status, "approved"))).orderBy(desc(reviews.createdAt)),
    getCategories(),
  ]);
  const category = cats.find((c) => c.id === p.categoryId)!;
  const parent = cats.find((c) => c.id === category.parentId) ?? null;
  return { product: p, images, reviews: revs, category, parent, rating: revs.length ? revs.reduce((n, r) => n + r.rating, 0) / revs.length : 0 };
});

export async function related(p: Product, limit = 4) {
  const rows = await db.select().from(products).where(and(active, ne(products.id, p.id), sql`${products.stock} > 0`));
  const score = (x: Product) =>
    (x.categoryId === p.categoryId ? 5 : 0) + (x.gemstone && x.gemstone === p.gemstone ? 6 : 0) + (x.jewelleryType && x.jewelleryType === p.jewelleryType ? 3 : 0) +
    (x.kind === p.kind ? 2 : 0) + (x.colour && x.colour === p.colour ? 2 : 0) - Math.min(3, Math.abs(Math.log((x.price + 1) / (p.price + 1))));
  return toCards(rows.sort((a, b) => score(b) - score(a)).slice(0, limit));
}

// ---------- finders
export const allActive = cache(async () => db.select().from(products).where(and(active, sql`${products.stock} > 0`)).orderBy(desc(products.sold)));

// Loose stones in these sub-categories, followed by jewellery that uses the same stones.
export async function byStone(slugs: string[], limit = 12) {
  const cats = (await getCategories()).filter((c) => c.parentId && slugs.includes(c.slug));
  if (!cats.length) return [];
  const links = await db.select().from(productCategories).where(inArray(productCategories.categoryId, cats.map((c) => c.id)));
  const inCats = new Set(links.map((l) => l.productId));
  const rows = await allActive();
  const names = new Set(rows.filter((p) => inCats.has(p.id) && p.gemstone).map((p) => p.gemstone));
  const found = rows.filter((p) => inCats.has(p.id) || (p.gemstone && names.has(p.gemstone)));
  return toCards([...found.filter((p) => p.kind === "gemstone"), ...found.filter((p) => p.kind !== "gemstone")].slice(0, limit));
}

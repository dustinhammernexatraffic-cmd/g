import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/auth";
import { categoryHref, COLLECTIONS, getCategoryTree } from "@/lib/catalog";
import { getPosts } from "@/lib/content";
import { db } from "@/lib/db";
import { products } from "@/lib/schema";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [tree, posts, list] = await Promise.all([getCategoryTree(), getPosts(), db.select({ slug: products.slug }).from(products).where(eq(products.status, "active"))]);
  const paths = [
    "/", "/shop", "/about", "/contact", "/blog", "/faqs", "/custom-design", "/consultation", "/certificate-verification", "/track-order",
    "/finder/gemstone", "/finder/birthstone", "/finder/zodiac", "/finder/gift", "/policies/shipping", "/policies/returns", "/policies/privacy", "/policies/terms",
    ...Object.keys(COLLECTIONS).map((c) => `/shop/${c}`),
    ...tree.flatMap((c) => [categoryHref(c), ...c.children.map((x) => categoryHref(x, c))]),
    ...list.map((p) => `/product/${p.slug}`),
    ...posts.map((p) => `/blog/${p.slug}`),
  ];
  return [...new Set(paths)].map((p) => ({ url: `${siteUrl()}${p === "/" ? "" : p}` }));
}

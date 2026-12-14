import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "./db";
import { pages, posts } from "./schema";

export const getPage = cache(async (slug: string) => (await db.select().from(pages).where(eq(pages.slug, slug)).limit(1))[0] ?? null);
export const getPosts = cache(async () => db.select().from(posts).where(eq(posts.published, true)).orderBy(desc(posts.createdAt)));
export const getPost = cache(async (slug: string) => (await db.select().from(posts).where(and(eq(posts.slug, slug), eq(posts.published, true))).limit(1))[0] ?? null);

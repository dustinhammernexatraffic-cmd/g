import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { cartItems, passwordResets, sessions, users, wishlistItems } from "./schema";

const SESSION = "sid";
const VISITOR = "vid";
const DAY = 86_400_000;

export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export const cookieOptions = (maxAgeDays: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: siteUrl().startsWith("https://"),
  path: "/",
  maxAge: maxAgeDays * 86_400,
});

export const getUser = cache(async () => {
  const token = (await cookies()).get(SESSION)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!row || row.user.blocked) return null;
  const { passwordHash: _omit, ...user } = row.user;
  return user;
});

export async function requireUser(next = "/account") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// Called by every admin page and every admin action, not only by the layout.
export async function requireAdmin() {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/");
  return user;
}

export async function startSession(userId: number) {
  const jar = await cookies();
  const token = randomBytes(32).toString("base64url");
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + 30 * DAY) });
  jar.set(SESSION, token, cookieOptions(30));
  const guest = jar.get(VISITOR)?.value;
  if (guest) await mergeVisitor(guest, `u${userId}`);
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  jar.delete(SESSION);
}

export const endAllSessions = (userId: number) => db.delete(sessions).where(eq(sessions.userId, userId));

// The key that owns a cart and wishlist: the account when signed in, else an anonymous cookie.
export async function getVisitorId() {
  const user = await getUser();
  return user ? `u${user.id}` : ((await cookies()).get(VISITOR)?.value ?? null);
}

export async function ensureVisitorId() {
  const existing = await getVisitorId();
  if (existing) return existing;
  const created = randomBytes(18).toString("base64url");
  (await cookies()).set(VISITOR, created, cookieOptions(90));
  return created;
}

async function mergeVisitor(from: string, to: string) {
  if (from === to || /^u\d+$/.test(from)) return;
  const [guestCart, ownCart] = await Promise.all([
    db.select().from(cartItems).where(eq(cartItems.visitorId, from)),
    db.select().from(cartItems).where(eq(cartItems.visitorId, to)),
  ]);
  for (const item of guestCart) {
    const same = ownCart.find((o) => o.productId === item.productId && JSON.stringify(o.variant) === JSON.stringify(item.variant));
    if (same) await db.delete(cartItems).where(eq(cartItems.id, item.id));
    else await db.update(cartItems).set({ visitorId: to }).where(eq(cartItems.id, item.id));
  }
  const saved = await db.select().from(wishlistItems).where(eq(wishlistItems.visitorId, from));
  if (saved.length) {
    await db.insert(wishlistItems).values(saved.map((s) => ({ visitorId: to, productId: s.productId }))).onConflictDoNothing();
    await db.delete(wishlistItems).where(eq(wishlistItems.visitorId, from));
  }
}

export async function createPasswordReset(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await db.delete(passwordResets).where(eq(passwordResets.userId, userId));
  await db.insert(passwordResets).values({ tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + 3_600_000) });
  return `${siteUrl()}/reset-password?token=${token}`;
}

export async function consumePasswordReset(token: string) {
  const [row] = await db
    .delete(passwordResets)
    .where(and(eq(passwordResets.tokenHash, sha256(token)), gt(passwordResets.expiresAt, new Date())))
    .returning();
  return row?.userId ?? null;
}

// Only allow redirects back into this site.
export const safeNext = (next: unknown, fallback = "/account") =>
  typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : fallback;

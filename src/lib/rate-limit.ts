import "server-only";
import { headers } from "next/headers";

// In-memory limiter: enough for a single server. Use a shared store if you run several.
const hits = new Map<string, number[]>();

export async function allow(action: string, limit: number, windowMinutes: number, extra = "") {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const key = `${action}:${ip}:${extra}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMinutes * 60_000);
  if (recent.length >= limit) return false;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - (v.at(-1) ?? 0) > 3_600_000) hits.delete(k);
  return true;
}

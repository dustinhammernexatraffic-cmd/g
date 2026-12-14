"use client";

import { useSyncExternalStore } from "react";

// Small lists kept in this browser: products to compare, and recently viewed ones.
const EMPTY: number[] = [];
const cache = new Map<string, { raw: string | null; list: number[] }>();

function read(key: string) {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.list;
  let list = EMPTY;
  try {
    const parsed = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) list = parsed.filter((n) => Number.isInteger(n));
  } catch {}
  cache.set(key, { raw, list });
  return list;
}

function write(key: string, list: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
  window.dispatchEvent(new Event(`list:${key}`));
}

function subscribe(key: string, cb: () => void) {
  window.addEventListener(`list:${key}`, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(`list:${key}`, cb);
    window.removeEventListener("storage", cb);
  };
}

const useList = (key: string) => useSyncExternalStore((cb) => subscribe(key, cb), () => read(key), () => EMPTY);

export const COMPARE_MAX = 4;
export const useCompare = () => useList("compare");
export function toggleCompare(id: number): "added" | "removed" | "full" {
  const list = read("compare");
  if (list.includes(id)) {
    write("compare", list.filter((x) => x !== id));
    return "removed";
  }
  if (list.length >= COMPARE_MAX) return "full";
  write("compare", [...list, id]);
  return "added";
}
export const clearCompare = () => write("compare", []);

export const useRecent = () => useList("recent");
export const addRecent = (id: number) => write("recent", [id, ...read("recent").filter((x) => x !== id)].slice(0, 12));

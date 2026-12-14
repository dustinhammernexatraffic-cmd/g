import "server-only";
import { cache } from "react";
import { db } from "./db";
import { settings } from "./schema";
import { DEFAULT_SETTINGS, type StoreSettings } from "./settings-defaults";

export type { StoreSettings };

export const getSettings = cache(async (): Promise<StoreSettings> => {
  const rows = await db.select().from(settings);
  return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) } as StoreSettings;
});

export async function saveSettings(values: Partial<StoreSettings>) {
  for (const [key, value] of Object.entries(values)) {
    await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  }
}

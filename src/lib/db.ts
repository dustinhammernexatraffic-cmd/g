import { mkdirSync } from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.DATABASE_URL || "file:./data/store.db";

function open() {
  if (url.startsWith("file:")) mkdirSync("./data", { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
  return drizzle(client, { schema });
}

// Reuse one connection across hot reloads in development.
const store = globalThis as unknown as { __db?: ReturnType<typeof open> };
export const db = (store.__db ??= open());
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

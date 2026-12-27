import { mkdirSync } from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema.ts";

function open() {
  const url = process.env.TURSO_DATABASE_URL || "file:./data/reading.db";
  if (url.startsWith("file:")) {
    // A serverless host has no lasting disk, so a local file there would silently lose notes.
    if (process.env.VERCEL) throw new Error("Set TURSO_DATABASE_URL before deploying (see DEPLOY.md).");
    mkdirSync("data", { recursive: true });
  }
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
  return drizzle(client, { schema });
}

type Db = ReturnType<typeof open>;
const cache = globalThis as unknown as { __db?: Db };

export function db(): Db {
  return (cache.__db ??= open());
}

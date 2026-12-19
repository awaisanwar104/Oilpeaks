import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

/*
  One libSQL client for the whole app.
  - Local / build: a file database (file:./data/oilpeaks.db).
  - Production (Netlify): a hosted Turso database via env vars.
  Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN) in the deploy env.
*/
const url = process.env.TURSO_DATABASE_URL ?? "file:./data/oilpeaks.db";
const authToken = process.env.TURSO_AUTH_TOKEN;

const globalForDb = globalThis as unknown as {
  __libsql?: ReturnType<typeof createClient>;
};

const client =
  globalForDb.__libsql ?? createClient({ url, authToken });
if (process.env.NODE_ENV !== "production") globalForDb.__libsql = client;

export const db = drizzle(client, { schema });
export { schema };

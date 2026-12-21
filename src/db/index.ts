import "server-only";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

/*
  One database client for the whole app.
  - Production (Netlify + Neon): the built-in Netlify Database injects the
    connection string automatically. Depending on the version it is named
    NETLIFY_DATABASE_URL or NETLIFY_DB_URL, so we read both. DATABASE_URL still
    wins if you set it explicitly.
  - Local dev: no URL -> an in-process Postgres (PGlite) persisted to ./data/pg,
    so you can migrate, seed and run the app with no database server.
*/
const url =
  process.env.DATABASE_URL ??
  process.env.NETLIFY_DATABASE_URL ??
  process.env.NETLIFY_DB_URL ??
  "";

type DB = NeonHttpDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: DB };

function create(): DB {
  if (url) {
    return drizzleNeon(neon(url), { schema });
  }
  // Local only. PGlite is required lazily so production never loads the WASM.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/pglite");
  return drizzle(new PGlite("./data/pg"), { schema }) as unknown as DB;
}

export const db: DB = globalForDb.__db ?? create();
if (process.env.NODE_ENV !== "production") globalForDb.__db = db;

export { schema };

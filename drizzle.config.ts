import type { Config } from "drizzle-kit";

export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      process.env.NETLIFY_DATABASE_URL ??
      process.env.NETLIFY_DB_URL ??
      "postgres://localhost:5432/oilpeaks",
  },
} satisfies Config;

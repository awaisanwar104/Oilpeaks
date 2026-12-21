# Oilpeaks

Modern cloud POS for oil-change, lube, tyre and car-wash shops.
Built with **Next.js 16, React 19, Tailwind CSS 4, Drizzle ORM + Postgres (Neon)**.

## Local development

```bash
npm install
npm run db:setup   # create + seed a local Postgres (PGlite, ./data/pg)
npm run dev
```

No database server needed locally — PGlite runs Postgres in-process.

## Database

Drizzle ORM over Postgres. Locally it uses PGlite; in production it uses
**Neon** (via Netlify DB) through the serverless HTTP driver.

```bash
npm run db:generate   # regenerate migrations after editing src/db/schema.ts
npm run db:migrate    # apply migrations (local, or Neon if DATABASE_URL set)
npm run db:seed       # load sample shop/products/customers
```

## Deploy to Netlify (Neon)

Netlify-managed database provisioning needs a credit-based Netlify plan. On the
free plan, use a database in your own **Neon** account (free tier) and give
Netlify the connection string:

1. Create a project/database at [console.neon.tech](https://console.neon.tech)
   and copy the connection string (starts with `postgresql://`).
2. Create the schema + sample data: open the **Neon SQL Editor** and run the
   contents of [`deploy/neon-setup.sql`](deploy/neon-setup.sql).
   (Or locally: `DATABASE_URL="<neon-url>" npm run db:setup`.)
3. In the Netlify site: **Site configuration → Environment variables** → add
   `NETLIFY_DATABASE_URL` = the Neon connection string (mark it secret).
4. Redeploy. Netlify builds with `@netlify/plugin-nextjs`; the app reads
   `DATABASE_URL` / `NETLIFY_DATABASE_URL` / `NETLIFY_DB_URL` at request time.

`/dashboard` and `/pos` are server-rendered on demand and read the database at
request time.

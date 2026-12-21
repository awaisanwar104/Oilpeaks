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

1. Enable the built-in **Netlify Database** (Neon) on the site — from the site
   dashboard, or run `netlify db init --yes` with the Netlify CLI. It provisions
   a Neon Postgres database and injects the connection string automatically
   (`NETLIFY_DATABASE_URL` / `NETLIFY_DB_URL`). The old "install the Neon
   extension" flow is retired and no longer creates databases.
2. Create the schema + sample data: open the **Neon SQL Editor** and run the
   contents of [`deploy/neon-setup.sql`](deploy/neon-setup.sql).
   (Or locally: `DATABASE_URL="<neon-url>" npm run db:setup`.)
3. Redeploy so the running app picks up the connection string — Netlify builds
   with `@netlify/plugin-nextjs`.

`/dashboard` and `/pos` are server-rendered on demand and read the database at
request time.

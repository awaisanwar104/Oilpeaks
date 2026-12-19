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

1. In Netlify, add **Netlify DB** (Neon) to the site — it injects
   `NETLIFY_DATABASE_URL` automatically.
2. Create the schema + sample data: open the **Neon SQL Editor** and run the
   contents of [`deploy/neon-setup.sql`](deploy/neon-setup.sql).
   (Or locally: `DATABASE_URL="<neon-url>" npm run db:setup`.)
3. Push / merge — Netlify builds with `@netlify/plugin-nextjs`.

`/dashboard` and `/pos` are server-rendered on demand and read the database at
request time.

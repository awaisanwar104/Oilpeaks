# Oilpeaks

Modern cloud POS for oil-change, lube, tyre and car-wash shops.
Built with **Next.js 16, React 19, Tailwind CSS 4, Drizzle ORM + libSQL/Turso**.

## Local development

```bash
npm install
npm run db:setup   # create + seed the local SQLite file (data/oilpeaks.db)
npm run dev
```

## Database

Drizzle ORM over libSQL. Locally it uses a file DB; in production it uses a
hosted **Turso** database so it works on serverless (Netlify).

```bash
npm run db:generate   # regenerate migrations after editing src/db/schema.ts
npm run db:migrate    # apply migrations
npm run db:seed       # load sample shop/products/customers
```

## Deploy to Netlify

1. Create a free Turso database and copy its URL + auth token (see `.env.example`).
2. In Netlify → Site settings → Environment variables, add
   `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. Point those same vars at Turso locally and run `npm run db:setup` once to
   create and seed the production schema.
4. Push — Netlify builds with `@netlify/plugin-nextjs`.

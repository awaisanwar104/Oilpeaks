import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./index";

/*
  Self-healing schema.

  New feature columns/tables (categories, brands, product.category_id, ...) are
  applied by deploy/neon-*.sql, but a live database that was created before
  those features existed will be missing them until someone runs the SQL by
  hand. Rather than let every products-based page crash with
  `column "category_id" does not exist`, we bring the schema up to date on the
  first request after a cold start.

  - Idempotent: every statement is `IF NOT EXISTS` / guarded, so running it
    against an already-current database is a no-op.
  - Cheap on the happy path: a `limit 0` probe short-circuits when the columns
    already exist, so we only pay for the DDL on a stale database.
  - Memoized per server instance, so it runs at most once per cold start.
*/

const STATEMENTS: string[] = [
  `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email" text`,
  `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_hash" text`,
  `DO $$ BEGIN
     ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE("email");
   EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL; END $$`,
  `CREATE TABLE IF NOT EXISTS "categories" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "name" text NOT NULL,
     "is_service" boolean DEFAULT false NOT NULL,
     "sort_order" integer DEFAULT 0 NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "brands" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "name" text NOT NULL
   )`,
  `ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "category_id" text`,
  `ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "brand_id" text`,
  // Branded-receipt fields on the shop.
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "address" text`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "ntn" text`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "logo_url" text`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "bay_count" integer NOT NULL DEFAULT 3`,
  // Suppliers (for purchase orders) and active service-bay sessions.
  `CREATE TABLE IF NOT EXISTS "suppliers" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "name" text NOT NULL,
     "mobile" text,
     "note" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS "bay_sessions" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "bay_no" integer NOT NULL,
     "customer_id" text,
     "label" text NOT NULL,
     "note" text,
     "started_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "suppliers_shop_idx" ON "suppliers" ("shop_id")`,
  `CREATE INDEX IF NOT EXISTS "bay_sessions_shop_idx" ON "bay_sessions" ("shop_id")`,
  // Idempotency key for invoices (stops duplicate sales on a retry/double-tap).
  `ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "client_ref" text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "invoices_shop_client_ref_idx" ON "invoices" ("shop_id", "client_ref")`,
  // Auth attempts, for login/signup rate limiting.
  `CREATE TABLE IF NOT EXISTS "auth_attempts" (
     "id" text PRIMARY KEY NOT NULL,
     "bucket" text NOT NULL,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "auth_attempts_bucket_idx" ON "auth_attempts" ("bucket", "created_at")`,
  // Email verification / password reset: one-time codes + verified flag.
  `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verified" boolean NOT NULL DEFAULT false`,
  `CREATE TABLE IF NOT EXISTS "email_otps" (
     "id" text PRIMARY KEY NOT NULL,
     "email" text NOT NULL,
     "purpose" text NOT NULL,
     "code_hash" text NOT NULL,
     "attempts" integer NOT NULL DEFAULT 0,
     "expires_at" timestamptz NOT NULL,
     "used_at" timestamptz,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "email_otps_lookup_idx" ON "email_otps" ("email", "purpose")`,
  // Purchases (stock-in) + supplier payables.
  `ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "payable_balance" double precision NOT NULL DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS "purchases" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "supplier_id" text,
     "reference" text,
     "total" double precision NOT NULL DEFAULT 0,
     "amount_paid" double precision NOT NULL DEFAULT 0,
     "remaining" double precision NOT NULL DEFAULT 0,
     "note" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "purchases_shop_idx" ON "purchases" ("shop_id", "created_at")`,
  `CREATE TABLE IF NOT EXISTS "purchase_items" (
     "id" text PRIMARY KEY NOT NULL,
     "purchase_id" text NOT NULL,
     "product_id" text,
     "name" text NOT NULL,
     "qty" integer NOT NULL,
     "cost" double precision NOT NULL,
     "line_total" double precision NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "purchase_items_purchase_idx" ON "purchase_items" ("purchase_id")`,
  `CREATE TABLE IF NOT EXISTS "supplier_payments" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "supplier_id" text NOT NULL,
     "amount" double precision NOT NULL,
     "note" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "supplier_payments_shop_idx" ON "supplier_payments" ("shop_id", "supplier_id")`,
  // Void / return support: a voided sale or purchase keeps its row but is
  // reversed (stock + money) and excluded from all income math.
  `ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "voided_at" timestamptz`,
  `ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "voided_at" timestamptz`,
  // Khata repayment ledger — when/how much each customer paid down.
  `CREATE TABLE IF NOT EXISTS "khata_payments" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "customer_id" text NOT NULL,
     "amount" double precision NOT NULL,
     "note" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "khata_payments_shop_idx" ON "khata_payments" ("shop_id", "customer_id")`,
  // Staff roles (manager | cashier | mechanic) — older DBs may predate it.
  `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'manager'`,
  // Platform / subscription fields on shops (super-admin managed).
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'active'`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "plan" text NOT NULL DEFAULT 'free'`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_status" text NOT NULL DEFAULT 'trial'`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_until" timestamptz`,
  // Activity log — who did which important action.
  `CREATE TABLE IF NOT EXISTS "audit_log" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "user_id" text,
     "user_name" text,
     "action" text NOT NULL,
     "entity" text,
     "detail" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "audit_log_shop_idx" ON "audit_log" ("shop_id", "created_at")`,
  // Shop subscription payments (super-admin ledger).
  `CREATE TABLE IF NOT EXISTS "shop_payments" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "amount" double precision NOT NULL,
     "method" text NOT NULL DEFAULT 'cash',
     "note" text,
     "period_end" timestamptz,
     "paid_at" timestamptz DEFAULT now() NOT NULL,
     "recorded_by" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "shop_payments_shop_idx" ON "shop_payments" ("shop_id", "paid_at")`,
  // Platform broadcast announcements.
  `CREATE TABLE IF NOT EXISTS "announcements" (
     "id" text PRIMARY KEY NOT NULL,
     "title" text NOT NULL,
     "body" text NOT NULL,
     "level" text NOT NULL DEFAULT 'info',
     "active" boolean NOT NULL DEFAULT true,
     "created_by" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "announcements_active_idx" ON "announcements" ("active", "created_at")`,
  // Backfill categories from each product's legacy "kind".
  `INSERT INTO "categories" ("id", "shop_id", "name", "is_service", "sort_order")
   SELECT DISTINCT 'cat_' || md5(p.shop_id || '|' || p.kind), p.shop_id,
     initcap(replace(p.kind, '-', ' ')), p.kind IN ('service', 'wash'), 0
   FROM "products" p
   WHERE p.category_id IS NULL
     AND NOT EXISTS (SELECT 1 FROM "categories" c WHERE c.id = 'cat_' || md5(p.shop_id || '|' || p.kind))`,
  `UPDATE "products" p SET "category_id" = 'cat_' || md5(p.shop_id || '|' || p.kind)
   WHERE p.category_id IS NULL`,
  // Seed default categories for any shop that still has none.
  `INSERT INTO "categories" ("id", "shop_id", "name", "is_service", "sort_order")
   SELECT 'cat_' || md5(s.id || '|' || d.name), s.id, d.name, d.is_service, d.ord
   FROM "shops" s
   CROSS JOIN (VALUES
     ('Engine Oil', false, 0), ('Oil Filter', false, 1), ('Air Filter', false, 2),
     ('Accessory', false, 3), ('Battery', false, 4), ('Tyre', false, 5),
     ('Service', true, 6), ('Car Wash', true, 7)
   ) AS d(name, is_service, ord)
   WHERE NOT EXISTS (SELECT 1 FROM "categories" c WHERE c.shop_id = s.id)`,
  `CREATE INDEX IF NOT EXISTS "brands_shop_idx" ON "brands" ("shop_id")`,
  `CREATE INDEX IF NOT EXISTS "categories_shop_idx" ON "categories" ("shop_id")`,
  `CREATE INDEX IF NOT EXISTS "customers_shop_idx" ON "customers" ("shop_id")`,
  `CREATE INDEX IF NOT EXISTS "expenses_shop_idx" ON "expenses" ("shop_id")`,
  `ALTER TABLE "invoice_items" ADD COLUMN IF NOT EXISTS "unit_cost" double precision NOT NULL DEFAULT 0`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "tax_percent" double precision NOT NULL DEFAULT 0`,
  `ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "receipt_footer" text`,
  `ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "tax" double precision NOT NULL DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS "backups" (
     "id" text PRIMARY KEY NOT NULL,
     "shop_id" text NOT NULL,
     "kind" text NOT NULL DEFAULT 'auto',
     "payload" text NOT NULL,
     "summary" text,
     "created_at" timestamptz DEFAULT now() NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS "backups_shop_idx" ON "backups" ("shop_id", "created_at")`,
  `CREATE INDEX IF NOT EXISTS "invoice_items_invoice_idx" ON "invoice_items" ("invoice_id")`,
  `CREATE INDEX IF NOT EXISTS "invoice_items_product_idx" ON "invoice_items" ("product_id")`,
  `CREATE INDEX IF NOT EXISTS "invoices_shop_idx" ON "invoices" ("shop_id")`,
  `CREATE INDEX IF NOT EXISTS "invoices_shop_created_idx" ON "invoices" ("shop_id", "created_at")`,
  `CREATE INDEX IF NOT EXISTS "invoices_customer_idx" ON "invoices" ("customer_id")`,
  `CREATE INDEX IF NOT EXISTS "products_shop_idx" ON "products" ("shop_id")`,
  `CREATE INDEX IF NOT EXISTS "products_category_idx" ON "products" ("category_id")`,
  `CREATE INDEX IF NOT EXISTS "vehicles_customer_idx" ON "vehicles" ("customer_id")`,
];

async function run(): Promise<void> {
  // Schema upgrade: only when the newest columns are missing.
  let schemaCurrent = false;
  try {
    await db.execute(sql`select "category_id", "brand_id" from "products" limit 0`);
    await db.execute(sql`select "logo_url", "bay_count" from "shops" limit 0`);
    await db.execute(sql`select 1 from "suppliers" limit 0`);
    await db.execute(sql`select 1 from "bay_sessions" limit 0`);
    await db.execute(sql`select "client_ref" from "invoices" limit 0`);
    await db.execute(sql`select 1 from "auth_attempts" limit 0`);
    await db.execute(sql`select "email_verified" from "users" limit 0`);
    await db.execute(sql`select 1 from "email_otps" limit 0`);
    await db.execute(sql`select "payable_balance" from "suppliers" limit 0`);
    await db.execute(sql`select 1 from "purchases" limit 0`);
    await db.execute(sql`select 1 from "supplier_payments" limit 0`);
    await db.execute(sql`select "voided_at" from "invoices" limit 0`);
    await db.execute(sql`select "voided_at" from "purchases" limit 0`);
    await db.execute(sql`select 1 from "khata_payments" limit 0`);
    await db.execute(sql`select "role" from "users" limit 0`);
    await db.execute(sql`select "status", "sub_status" from "shops" limit 0`);
    await db.execute(sql`select 1 from "audit_log" limit 0`);
    await db.execute(sql`select 1 from "shop_payments" limit 0`);
    await db.execute(sql`select 1 from "announcements" limit 0`);
    await db.execute(sql`select "unit_cost" from "invoice_items" limit 0`);
    await db.execute(sql`select "tax_percent", "receipt_footer" from "shops" limit 0`);
    await db.execute(sql`select "tax" from "invoices" limit 0`);
    await db.execute(sql`select 1 from "backups" limit 0`);
    schemaCurrent = true;
  } catch {
    // Column missing (or table empty of these columns) -> apply the upgrade.
  }
  if (!schemaCurrent) {
    for (const stmt of STATEMENTS) {
      try {
        await db.execute(sql.raw(stmt));
      } catch (e) {
        // Keep going: a single failing guarded step must not block the rest.
        console.error("ensureSchema step failed:", (e as Error)?.message);
      }
    }
  }
  // Data correction: clear any negative stock left by the old oversell bug.
  // Cheap and affects zero rows once clean; runs once per server instance.
  try {
    await db.execute(sql`update "products" set "stock" = 0 where "stock" < 0`);
  } catch {
    /* non-fatal */
  }
}

let ran: Promise<void> | null = null;

/** Bring the live database up to date, at most once per server instance. */
export function ensureSchema(): Promise<void> {
  if (!ran) {
    ran = run().catch((e) => {
      ran = null; // allow a retry on the next request if it blew up entirely
      throw e;
    });
  }
  return ran;
}

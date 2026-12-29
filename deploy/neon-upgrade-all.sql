-- Oilpeaks: ONE idempotent upgrade. Paste the whole thing into the Neon SQL
-- Editor and run it. Safe to run as many times as you like. It brings any
-- older Oilpeaks database fully up to date: login columns, categories/brands,
-- and performance indexes. Run this if login/signup is failing.

-- ========== 1) Auth columns (login) ==========
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_hash" text;
DO $$ BEGIN
  ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE("email");
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL; END $$;

-- ========== 2) Categories + brands ==========
CREATE TABLE IF NOT EXISTS "categories" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "name" text NOT NULL,
  "is_service" boolean DEFAULT false NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL
);
CREATE TABLE IF NOT EXISTS "brands" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "name" text NOT NULL
);
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "category_id" text;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "brand_id" text;

DO $$ BEGIN
  ALTER TABLE "categories" ADD CONSTRAINT "categories_shop_id_shops_id_fk"
    FOREIGN KEY ("shop_id") REFERENCES "shops"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "brands" ADD CONSTRAINT "brands_shop_id_shops_id_fk"
    FOREIGN KEY ("shop_id") REFERENCES "shops"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk"
    FOREIGN KEY ("category_id") REFERENCES "categories"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk"
    FOREIGN KEY ("brand_id") REFERENCES "brands"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Backfill categories from existing products' legacy "kind", then link.
INSERT INTO "categories" ("id", "shop_id", "name", "is_service", "sort_order")
SELECT DISTINCT
  'cat_' || md5(p.shop_id || '|' || p.kind), p.shop_id,
  initcap(replace(p.kind, '-', ' ')), p.kind IN ('service', 'wash'), 0
FROM "products" p
WHERE p.category_id IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM "categories" c WHERE c.id = 'cat_' || md5(p.shop_id || '|' || p.kind)
  );

UPDATE "products" p
SET "category_id" = 'cat_' || md5(p.shop_id || '|' || p.kind)
WHERE p.category_id IS NULL;

-- Seed default categories for any shop that still has none.
INSERT INTO "categories" ("id", "shop_id", "name", "is_service", "sort_order")
SELECT 'cat_' || md5(s.id || '|' || d.name), s.id, d.name, d.is_service, d.ord
FROM "shops" s
CROSS JOIN (VALUES
  ('Engine Oil', false, 0), ('Oil Filter', false, 1), ('Air Filter', false, 2),
  ('Accessory', false, 3), ('Battery', false, 4), ('Tyre', false, 5),
  ('Service', true, 6), ('Car Wash', true, 7)
) AS d(name, is_service, ord)
WHERE NOT EXISTS (SELECT 1 FROM "categories" c WHERE c.shop_id = s.id);

-- ========== 3) Performance indexes ==========
CREATE INDEX IF NOT EXISTS "brands_shop_idx" ON "brands" ("shop_id");
CREATE INDEX IF NOT EXISTS "categories_shop_idx" ON "categories" ("shop_id");
CREATE INDEX IF NOT EXISTS "customers_shop_idx" ON "customers" ("shop_id");
CREATE INDEX IF NOT EXISTS "expenses_shop_idx" ON "expenses" ("shop_id");
CREATE INDEX IF NOT EXISTS "invoice_items_invoice_idx" ON "invoice_items" ("invoice_id");
CREATE INDEX IF NOT EXISTS "invoice_items_product_idx" ON "invoice_items" ("product_id");
CREATE INDEX IF NOT EXISTS "invoices_shop_idx" ON "invoices" ("shop_id");
CREATE INDEX IF NOT EXISTS "invoices_shop_created_idx" ON "invoices" ("shop_id", "created_at");
CREATE INDEX IF NOT EXISTS "invoices_customer_idx" ON "invoices" ("customer_id");
CREATE INDEX IF NOT EXISTS "products_shop_idx" ON "products" ("shop_id");
CREATE INDEX IF NOT EXISTS "products_category_idx" ON "products" ("category_id");
CREATE INDEX IF NOT EXISTS "vehicles_customer_idx" ON "vehicles" ("customer_id");

-- ========== 4) Hardening: invoice idempotency + auth rate limiting ==========
ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "client_ref" text;
CREATE UNIQUE INDEX IF NOT EXISTS "invoices_shop_client_ref_idx"
  ON "invoices" ("shop_id", "client_ref");
CREATE TABLE IF NOT EXISTS "auth_attempts" (
  "id" text PRIMARY KEY NOT NULL,
  "bucket" text NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "auth_attempts_bucket_idx"
  ON "auth_attempts" ("bucket", "created_at");

-- Email verification (signup OTP) + password reset codes.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verified" boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS "email_otps" (
  "id" text PRIMARY KEY NOT NULL,
  "email" text NOT NULL,
  "purpose" text NOT NULL,
  "code_hash" text NOT NULL,
  "attempts" integer NOT NULL DEFAULT 0,
  "expires_at" timestamptz NOT NULL,
  "used_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "email_otps_lookup_idx"
  ON "email_otps" ("email", "purpose");

-- ========== 5) Purchases (stock-in) + supplier payables ==========
ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "payable_balance" double precision NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS "purchases" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "supplier_id" text,
  "reference" text,
  "total" double precision NOT NULL DEFAULT 0,
  "amount_paid" double precision NOT NULL DEFAULT 0,
  "remaining" double precision NOT NULL DEFAULT 0,
  "note" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "purchases_shop_idx" ON "purchases" ("shop_id", "created_at");
CREATE TABLE IF NOT EXISTS "purchase_items" (
  "id" text PRIMARY KEY NOT NULL,
  "purchase_id" text NOT NULL,
  "product_id" text,
  "name" text NOT NULL,
  "qty" integer NOT NULL,
  "cost" double precision NOT NULL,
  "line_total" double precision NOT NULL
);
CREATE INDEX IF NOT EXISTS "purchase_items_purchase_idx" ON "purchase_items" ("purchase_id");
CREATE TABLE IF NOT EXISTS "supplier_payments" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "supplier_id" text NOT NULL,
  "amount" double precision NOT NULL,
  "note" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "supplier_payments_shop_idx" ON "supplier_payments" ("shop_id", "supplier_id");

-- ── Void / return support ────────────────────────────────────────────────
-- A voided sale or purchase keeps its row but is reversed (stock + money) and
-- excluded from all income totals. Safe to run repeatedly.
ALTER TABLE "invoices"  ADD COLUMN IF NOT EXISTS "voided_at" timestamptz;
ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "voided_at" timestamptz;

-- ── Khata repayment ledger ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "khata_payments" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "customer_id" text NOT NULL,
  "amount" double precision NOT NULL,
  "note" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "khata_payments_shop_idx" ON "khata_payments" ("shop_id", "customer_id");

-- ── Staff roles ──────────────────────────────────────────────────────────
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'manager';

-- ── Activity log ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "audit_log" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "user_id" text,
  "user_name" text,
  "action" text NOT NULL,
  "entity" text,
  "detail" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "audit_log_shop_idx" ON "audit_log" ("shop_id", "created_at");

-- ── Platform / subscription fields (super-admin) ──────────────────────────
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'active';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "plan" text NOT NULL DEFAULT 'free';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_status" text NOT NULL DEFAULT 'trial';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_until" timestamptz;

-- ── Shop subscription payments ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "shop_payments" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "amount" double precision NOT NULL,
  "method" text NOT NULL DEFAULT 'cash',
  "note" text,
  "period_end" timestamptz,
  "paid_at" timestamptz DEFAULT now() NOT NULL,
  "recorded_by" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "shop_payments_shop_idx" ON "shop_payments" ("shop_id", "paid_at");

-- ── Broadcast announcements ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "announcements" (
  "id" text PRIMARY KEY NOT NULL,
  "title" text NOT NULL,
  "body" text NOT NULL,
  "level" text NOT NULL DEFAULT 'info',
  "active" boolean NOT NULL DEFAULT true,
  "created_by" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "announcements_active_idx" ON "announcements" ("active", "created_at");

-- ── Cost snapshot on invoice items (exact historical profit) ──────────────
ALTER TABLE "invoice_items" ADD COLUMN IF NOT EXISTS "unit_cost" double precision NOT NULL DEFAULT 0;

-- ── Sales tax / GST + receipt footer ──────────────────────────────────────
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "tax_percent" double precision NOT NULL DEFAULT 0;
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "receipt_footer" text;
ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "tax" double precision NOT NULL DEFAULT 0;

-- ── Stored data snapshots (automatic daily + manual restore points) ────────
CREATE TABLE IF NOT EXISTS "backups" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "kind" text NOT NULL DEFAULT 'auto',
  "payload" text NOT NULL,
  "summary" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "backups_shop_idx" ON "backups" ("shop_id", "created_at");

-- Oilpeaks purchases & supplier payables upgrade.
-- Safe to run multiple times. The app also self-heals this on cold start,
-- but run it once in Neon to apply immediately.

-- What the shop owes each supplier (udhaar), raised by unpaid purchases.
ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "payable_balance" double precision NOT NULL DEFAULT 0;

-- A stock-in: goods received from a supplier.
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

-- Payments the shop makes to suppliers, clearing part of the payable.
CREATE TABLE IF NOT EXISTS "supplier_payments" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "supplier_id" text NOT NULL,
  "amount" double precision NOT NULL,
  "note" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "supplier_payments_shop_idx" ON "supplier_payments" ("shop_id", "supplier_id");

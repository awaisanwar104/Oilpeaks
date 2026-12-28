-- Oilpeaks — platform admin fields on shops (idempotent). Safe to re-run.
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'active';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "plan" text NOT NULL DEFAULT 'free';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_status" text NOT NULL DEFAULT 'trial';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_until" timestamptz;

-- Phase 2: shop payments ledger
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

-- Phase 3: broadcast announcements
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

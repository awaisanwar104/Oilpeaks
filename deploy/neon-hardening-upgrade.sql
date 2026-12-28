-- Oilpeaks hardening upgrade (idempotency + rate limiting)
-- Safe to run multiple times. The app also self-heals this on cold start,
-- but run it once in Neon to apply immediately.

-- Idempotency key for invoices: a retry / double-tap with the same client_ref
-- returns the original invoice instead of creating a duplicate sale.
ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "client_ref" text;
CREATE UNIQUE INDEX IF NOT EXISTS "invoices_shop_client_ref_idx"
  ON "invoices" ("shop_id", "client_ref");

-- Auth attempts, for login/signup rate limiting (one row per attempt).
CREATE TABLE IF NOT EXISTS "auth_attempts" (
  "id" text PRIMARY KEY NOT NULL,
  "bucket" text NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "auth_attempts_bucket_idx"
  ON "auth_attempts" ("bucket", "created_at");

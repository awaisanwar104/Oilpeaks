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

-- Email verification (signup OTP) + password reset codes.
-- Verification only activates once RESEND_API_KEY is set in Netlify; without it
-- signups auto-verify and this column/table simply sit unused.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verified" boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS "email_otps" (
  "id" text PRIMARY KEY NOT NULL,
  "email" text NOT NULL,
  "purpose" text NOT NULL,          -- 'signup' | 'reset'
  "code_hash" text NOT NULL,        -- sha256 of the 6-digit code
  "attempts" integer NOT NULL DEFAULT 0,
  "expires_at" timestamptz NOT NULL,
  "used_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "email_otps_lookup_idx"
  ON "email_otps" ("email", "purpose");

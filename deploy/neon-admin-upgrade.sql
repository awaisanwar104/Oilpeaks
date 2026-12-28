-- Oilpeaks — platform admin fields on shops (idempotent). Safe to re-run.
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'active';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "plan" text NOT NULL DEFAULT 'free';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_status" text NOT NULL DEFAULT 'trial';
ALTER TABLE "shops" ADD COLUMN IF NOT EXISTS "sub_until" timestamptz;

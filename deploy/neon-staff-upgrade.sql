-- Oilpeaks — staff roles (idempotent). Adds the per-user role column.
-- Existing users become managers (full access). Run once on Neon; safe to re-run.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'manager';

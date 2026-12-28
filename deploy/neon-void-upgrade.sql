-- Oilpeaks — void / return support (idempotent).
-- A voided sale or purchase keeps its row but is reversed (stock + money) and
-- excluded from all income totals. Run once on Neon; safe to re-run.
ALTER TABLE "invoices"  ADD COLUMN IF NOT EXISTS "voided_at" timestamptz;
ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "voided_at" timestamptz;

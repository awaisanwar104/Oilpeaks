-- Oilpeaks — khata repayment ledger (idempotent). Run once on Neon; safe to re-run.
-- (Supplier payments already have their table; this adds the customer side.)
CREATE TABLE IF NOT EXISTS "khata_payments" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "customer_id" text NOT NULL,
  "amount" double precision NOT NULL,
  "note" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "khata_payments_shop_idx" ON "khata_payments" ("shop_id", "customer_id");

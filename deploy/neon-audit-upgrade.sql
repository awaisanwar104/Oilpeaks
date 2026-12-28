-- Oilpeaks — activity log (idempotent). Records who did which key action.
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

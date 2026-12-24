-- Oilpeaks performance indexes. Run once in the Neon SQL Editor on an
-- existing database. Safe to re-run. CREATE INDEX IF NOT EXISTS does not
-- lock out reads/writes for long on small tables; on large tables you may
-- prefer CREATE INDEX CONCURRENTLY (run each separately, outside a txn).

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

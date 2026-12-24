-- Oilpeaks upgrade: user-defined categories + brands for products.
-- Run once in the Neon SQL Editor on an EXISTING database. Safe to re-run.

-- 1) New tables ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "categories" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "name" text NOT NULL,
  "is_service" boolean DEFAULT false NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL
);

CREATE TABLE IF NOT EXISTS "brands" (
  "id" text PRIMARY KEY NOT NULL,
  "shop_id" text NOT NULL,
  "name" text NOT NULL
);

-- 2) New product columns ---------------------------------------------------
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "category_id" text;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "brand_id" text;

-- 3) Foreign keys (ignore if they already exist) ---------------------------
DO $$ BEGIN
  ALTER TABLE "categories" ADD CONSTRAINT "categories_shop_id_shops_id_fk"
    FOREIGN KEY ("shop_id") REFERENCES "shops"("id");
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "brands" ADD CONSTRAINT "brands_shop_id_shops_id_fk"
    FOREIGN KEY ("shop_id") REFERENCES "shops"("id");
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk"
    FOREIGN KEY ("category_id") REFERENCES "categories"("id");
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk"
    FOREIGN KEY ("brand_id") REFERENCES "brands"("id");
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL; END $$;

-- 4) Backfill categories from existing products' legacy "kind" -------------
INSERT INTO "categories" ("id", "shop_id", "name", "is_service", "sort_order")
SELECT DISTINCT
  'cat_' || md5(p.shop_id || '|' || p.kind),
  p.shop_id,
  initcap(replace(p.kind, '-', ' ')),
  p.kind IN ('service', 'wash'),
  0
FROM "products" p
WHERE p.category_id IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM "categories" c WHERE c.id = 'cat_' || md5(p.shop_id || '|' || p.kind)
  );

UPDATE "products" p
SET "category_id" = 'cat_' || md5(p.shop_id || '|' || p.kind)
WHERE p.category_id IS NULL;

-- 5) Seed default categories for any shop that still has none ---------------
INSERT INTO "categories" ("id", "shop_id", "name", "is_service", "sort_order")
SELECT 'cat_' || md5(s.id || '|' || d.name), s.id, d.name, d.is_service, d.ord
FROM "shops" s
CROSS JOIN (VALUES
  ('Engine Oil', false, 0),
  ('Oil Filter', false, 1),
  ('Air Filter', false, 2),
  ('Accessory', false, 3),
  ('Battery', false, 4),
  ('Tyre', false, 5),
  ('Service', true, 6),
  ('Car Wash', true, 7)
) AS d(name, is_service, ord)
WHERE NOT EXISTS (SELECT 1 FROM "categories" c WHERE c.shop_id = s.id);

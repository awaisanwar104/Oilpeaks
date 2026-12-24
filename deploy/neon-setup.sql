-- Oilpeaks: one-shot Neon/Postgres setup (schema + seed).
-- Paste into the Neon SQL Editor and run.

CREATE TABLE "customers" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"name" text NOT NULL,
	"mobile" text,
	"email" text,
	"address" text,
	"khata_balance" double precision DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "expenses" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"category" text NOT NULL,
	"amount" double precision NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "invoice_items" (
	"id" text PRIMARY KEY NOT NULL,
	"invoice_id" text NOT NULL,
	"product_id" text,
	"name" text NOT NULL,
	"price" double precision NOT NULL,
	"quantity" integer NOT NULL,
	"amount" double precision NOT NULL
);

CREATE TABLE "invoices" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"number" text NOT NULL,
	"customer_id" text,
	"vehicle_id" text,
	"customer_name" text,
	"subtotal" double precision NOT NULL,
	"discount" double precision DEFAULT 0 NOT NULL,
	"total" double precision NOT NULL,
	"payment_type" text DEFAULT 'cash' NOT NULL,
	"amount_received" double precision DEFAULT 0 NOT NULL,
	"remaining" double precision DEFAULT 0 NOT NULL,
	"promissory_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"name" text NOT NULL,
	"is_service" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);

CREATE TABLE "brands" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"name" text NOT NULL
);

CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"name" text NOT NULL,
	"pack" text,
	"kind" text DEFAULT 'oil' NOT NULL,
	"category_id" text,
	"brand_id" text,
	"is_service" boolean DEFAULT false NOT NULL,
	"price" double precision NOT NULL,
	"cost" double precision DEFAULT 0 NOT NULL,
	"stock" integer DEFAULT 0 NOT NULL,
	"min_stock" integer DEFAULT 0 NOT NULL
);

CREATE TABLE "shops" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"brand" text DEFAULT 'Oilpeaks' NOT NULL,
	"phone" text,
	"messaging_credits" double precision DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"password_hash" text,
	"role" text DEFAULT 'manager' NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);

CREATE TABLE "vehicles" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"plate" text NOT NULL,
	"make" text,
	"model" text,
	"oil_grade" text,
	"mileage" integer,
	"last_service_at" timestamp with time zone,
	"next_service_at" timestamp with time zone
);

ALTER TABLE "customers" ADD CONSTRAINT "customers_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "invoice_items" ADD CONSTRAINT "invoice_items_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "invoice_items" ADD CONSTRAINT "invoice_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "products" ADD CONSTRAINT "products_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "categories" ADD CONSTRAINT "categories_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "brands" ADD CONSTRAINT "brands_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "users" ADD CONSTRAINT "users_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;

-- shops
INSERT INTO "shops" ("id", "name", "brand", "phone", "messaging_credits", "created_at") VALUES ('shop_cargeek', 'Car Geek Auto Spa', 'Oilpeaks', '042-111-000-333', 142, '2026-12-19T16:10:35.988Z');

-- users
INSERT INTO "users" ("id", "shop_id", "name", "role") VALUES ('user_mg', 'shop_cargeek', 'Manager', 'manager');

-- products
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('o1', 'shop_cargeek', 'Shell Helix Ultra 5W-30', '4L', 'oil', false, 8500, 6400, 3, 10);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('o2', 'shop_cargeek', 'ZIC X7 0W-40', '4L', 'oil', false, 7200, 5300, 5, 12);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('o3', 'shop_cargeek', 'Total Quartz 5W-30', '4L', 'oil', false, 6800, 5000, 22, 10);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('o4', 'shop_cargeek', 'Mobil 1 0W-20', '4L', 'oil', false, 9500, 7200, 14, 8);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('o5', 'shop_cargeek', 'Caltex Havoline 10W-40', '3L', 'oil', false, 4200, 3100, 31, 10);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('f1', 'shop_cargeek', 'Toyota Genuine Oil Filter', '90915-YZZE1', 'filter', false, 1200, 700, 4, 15);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('f2', 'shop_cargeek', 'K&N Air Filter 33-2304', 'Single', 'filter', false, 3500, 2400, 2, 8);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('f3', 'shop_cargeek', 'Honda Cabin Filter', 'Single', 'filter', false, 1800, 1100, 17, 6);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('s1', 'shop_cargeek', 'Oil Change Labour', NULL, 'service', true, 500, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('s2', 'shop_cargeek', 'Engine Flush', NULL, 'service', true, 900, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('s3', 'shop_cargeek', 'AC Gas Refill', NULL, 'service', true, 2500, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('s4', 'shop_cargeek', 'Tyre Rotation', NULL, 'service', true, 800, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('s5', 'shop_cargeek', 'Wheel Balancing', NULL, 'service', true, 1200, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('w1', 'shop_cargeek', 'Full Wash & Lube', NULL, 'wash', true, 1500, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('w2', 'shop_cargeek', 'Interior Detailing', NULL, 'wash', true, 3500, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('w3', 'shop_cargeek', 'Underbody Wash', NULL, 'wash', true, 1000, 0, 0, 0);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('a1', 'shop_cargeek', 'Bosch Wiper Blade', 'Pair', 'accessory', false, 1500, 900, 12, 5);
INSERT INTO "products" ("id", "shop_id", "name", "pack", "kind", "is_service", "price", "cost", "stock", "min_stock") VALUES ('a2', 'shop_cargeek', 'Coolant Top-up', '1L', 'accessory', false, 700, 400, 20, 6);

-- customers
INSERT INTO "customers" ("id", "shop_id", "name", "mobile", "email", "address", "khata_balance", "created_at") VALUES ('c1', 'shop_cargeek', 'Abid Abdullah', '0320-5630222', NULL, NULL, 0, '2026-12-19T16:10:36.006Z');
INSERT INTO "customers" ("id", "shop_id", "name", "mobile", "email", "address", "khata_balance", "created_at") VALUES ('c2', 'shop_cargeek', 'Maj Tariq Malik', '0333-6841795', NULL, NULL, 8500, '2026-12-19T16:10:36.012Z');
INSERT INTO "customers" ("id", "shop_id", "name", "mobile", "email", "address", "khata_balance", "created_at") VALUES ('c3', 'shop_cargeek', 'Sohail Khan', '0305-4335668', NULL, NULL, 0, '2026-12-19T16:10:36.017Z');
INSERT INTO "customers" ("id", "shop_id", "name", "mobile", "email", "address", "khata_balance", "created_at") VALUES ('c4', 'shop_cargeek', 'Hamza Raza', '0321-4490182', NULL, NULL, 19900, '2026-12-19T16:10:36.018Z');

-- vehicles
INSERT INTO "vehicles" ("id", "customer_id", "plate", "make", "model", "oil_grade", "mileage", "last_service_at", "next_service_at") VALUES ('v_c1', 'c1', 'LEA-2048', 'Toyota', 'Corolla GLi', 'Shell Helix 5W-30', 48043, '2026-11-19T16:10:36.007Z', '2027-02-16T16:10:36.007Z');
INSERT INTO "vehicles" ("id", "customer_id", "plate", "make", "model", "oil_grade", "mileage", "last_service_at", "next_service_at") VALUES ('v_c2', 'c2', 'ICT-882', 'Honda', 'Civic RS', 'Mobil 1 0W-20', 47733, '2026-09-02T16:10:36.016Z', '2026-12-22T16:10:36.016Z');
INSERT INTO "vehicles" ("id", "customer_id", "plate", "make", "model", "oil_grade", "mileage", "last_service_at", "next_service_at") VALUES ('v_c3', 'c3', 'KHI-4100', 'Suzuki', 'Alto VXL', 'ZIC X7 10W-40', 51118, '2026-09-27T16:10:36.017Z', '2027-01-15T16:10:36.017Z');
INSERT INTO "vehicles" ("id", "customer_id", "plate", "make", "model", "oil_grade", "mileage", "last_service_at", "next_service_at") VALUES ('v_c4', 'c4', 'LHR-9812', 'Kia', 'Sportage AWD', 'Total Quartz 5W-30', 41377, '2026-06-10T16:10:36.019Z', '2026-12-21T16:10:36.019Z');

-- expenses
INSERT INTO "expenses" ("id", "shop_id", "category", "amount", "note", "created_at") VALUES ('e1', 'shop_cargeek', 'Rent', 45000, 'Shop rent', '2026-12-19T16:10:36.020Z');
INSERT INTO "expenses" ("id", "shop_id", "category", "amount", "note", "created_at") VALUES ('e2', 'shop_cargeek', 'Utilities', 12000, 'Electricity', '2026-12-19T16:10:36.020Z');
INSERT INTO "expenses" ("id", "shop_id", "category", "amount", "note", "created_at") VALUES ('e3', 'shop_cargeek', 'Salaries', 80000, 'Staff', '2026-12-19T16:10:36.020Z');

-- categories: derive from the demo products' kinds, then link products
INSERT INTO "categories" ("id", "shop_id", "name", "is_service", "sort_order")
SELECT DISTINCT
  'cat_' || md5(p.shop_id || '|' || p.kind), p.shop_id,
  initcap(replace(p.kind, '-', ' ')), p.kind IN ('service', 'wash'), 0
FROM "products" p
WHERE p.category_id IS NULL;

UPDATE "products" p
SET "category_id" = 'cat_' || md5(p.shop_id || '|' || p.kind)
WHERE p.category_id IS NULL;

-- performance indexes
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

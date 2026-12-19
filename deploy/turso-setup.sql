-- Oilpeaks: one-shot Turso setup (schema + seed).
-- Paste into the Turso web SQL console or: turso db shell <db> < turso-setup.sql

CREATE TABLE `customers` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`name` text NOT NULL,
	`mobile` text,
	`email` text,
	`address` text,
	`khata_balance` real DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`category` text NOT NULL,
	`amount` real NOT NULL,
	`note` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `invoice_items` (
	`id` text PRIMARY KEY NOT NULL,
	`invoice_id` text NOT NULL,
	`product_id` text,
	`name` text NOT NULL,
	`price` real NOT NULL,
	`quantity` integer NOT NULL,
	`amount` real NOT NULL,
	FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `invoices` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`number` text NOT NULL,
	`customer_id` text,
	`vehicle_id` text,
	`customer_name` text,
	`subtotal` real NOT NULL,
	`discount` real DEFAULT 0 NOT NULL,
	`total` real NOT NULL,
	`payment_type` text DEFAULT 'cash' NOT NULL,
	`amount_received` real DEFAULT 0 NOT NULL,
	`remaining` real DEFAULT 0 NOT NULL,
	`promissory_date` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`name` text NOT NULL,
	`pack` text,
	`kind` text DEFAULT 'oil' NOT NULL,
	`is_service` integer DEFAULT false NOT NULL,
	`price` real NOT NULL,
	`cost` real DEFAULT 0 NOT NULL,
	`stock` integer DEFAULT 0 NOT NULL,
	`min_stock` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `shops` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`brand` text DEFAULT 'Oilpeaks' NOT NULL,
	`phone` text,
	`messaging_credits` real DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);

CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`name` text NOT NULL,
	`role` text DEFAULT 'manager' NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE `vehicles` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`plate` text NOT NULL,
	`make` text,
	`model` text,
	`oil_grade` text,
	`mileage` integer,
	`last_service_at` integer,
	`next_service_at` integer,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action
);


-- shops
INSERT INTO shops (id, name, brand, phone, messaging_credits, created_at) VALUES ('shop_cargeek', 'Car Geek Auto Spa', 'Oilpeaks', '042-111-000-333', 142, 1797695930);

-- users
INSERT INTO users (id, shop_id, name, role) VALUES ('user_mg', 'shop_cargeek', 'Manager', 'manager');

-- products
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('o1', 'shop_cargeek', 'Shell Helix Ultra 5W-30', '4L', 'oil', 0, 8500, 6400, 3, 10);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('o2', 'shop_cargeek', 'ZIC X7 0W-40', '4L', 'oil', 0, 7200, 5300, 5, 12);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('o3', 'shop_cargeek', 'Total Quartz 5W-30', '4L', 'oil', 0, 6800, 5000, 22, 10);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('o4', 'shop_cargeek', 'Mobil 1 0W-20', '4L', 'oil', 0, 9500, 7200, 14, 8);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('o5', 'shop_cargeek', 'Caltex Havoline 10W-40', '3L', 'oil', 0, 4200, 3100, 31, 10);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('f1', 'shop_cargeek', 'Toyota Genuine Oil Filter', '90915-YZZE1', 'filter', 0, 1200, 700, 4, 15);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('f2', 'shop_cargeek', 'K&N Air Filter 33-2304', 'Single', 'filter', 0, 3500, 2400, 2, 8);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('f3', 'shop_cargeek', 'Honda Cabin Filter', 'Single', 'filter', 0, 1800, 1100, 17, 6);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('s1', 'shop_cargeek', 'Oil Change Labour', NULL, 'service', 1, 500, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('s2', 'shop_cargeek', 'Engine Flush', NULL, 'service', 1, 900, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('s3', 'shop_cargeek', 'AC Gas Refill', NULL, 'service', 1, 2500, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('s4', 'shop_cargeek', 'Tyre Rotation', NULL, 'service', 1, 800, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('s5', 'shop_cargeek', 'Wheel Balancing', NULL, 'service', 1, 1200, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('w1', 'shop_cargeek', 'Full Wash & Lube', NULL, 'wash', 1, 1500, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('w2', 'shop_cargeek', 'Interior Detailing', NULL, 'wash', 1, 3500, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('w3', 'shop_cargeek', 'Underbody Wash', NULL, 'wash', 1, 1000, 0, 0, 0);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('a1', 'shop_cargeek', 'Bosch Wiper Blade', 'Pair', 'accessory', 0, 1500, 900, 12, 5);
INSERT INTO products (id, shop_id, name, pack, kind, is_service, price, cost, stock, min_stock) VALUES ('a2', 'shop_cargeek', 'Coolant Top-up', '1L', 'accessory', 0, 700, 400, 20, 6);

-- customers
INSERT INTO customers (id, shop_id, name, mobile, email, address, khata_balance, created_at) VALUES ('c1', 'shop_cargeek', 'Abid Abdullah', '0320-5630222', NULL, NULL, 0, 1797695930);
INSERT INTO customers (id, shop_id, name, mobile, email, address, khata_balance, created_at) VALUES ('c2', 'shop_cargeek', 'Maj Tariq Malik', '0333-6841795', NULL, NULL, 8500, 1797695930);
INSERT INTO customers (id, shop_id, name, mobile, email, address, khata_balance, created_at) VALUES ('c3', 'shop_cargeek', 'Sohail Khan', '0305-4335668', NULL, NULL, 0, 1797695930);
INSERT INTO customers (id, shop_id, name, mobile, email, address, khata_balance, created_at) VALUES ('c4', 'shop_cargeek', 'Hamza Raza', '0321-4490182', NULL, NULL, 19900, 1797695930);

-- vehicles
INSERT INTO vehicles (id, customer_id, plate, make, model, oil_grade, mileage, last_service_at, next_service_at) VALUES ('v_c1', 'c1', 'LEA-2048', 'Toyota', 'Corolla GLi', 'Shell Helix 5W-30', 43733, 1795103930, 1802793530);
INSERT INTO vehicles (id, customer_id, plate, make, model, oil_grade, mileage, last_service_at, next_service_at) VALUES ('v_c2', 'c2', 'ICT-882', 'Honda', 'Civic RS', 'Mobil 1 0W-20', 51630, 1788364730, 1797955130);
INSERT INTO vehicles (id, customer_id, plate, make, model, oil_grade, mileage, last_service_at, next_service_at) VALUES ('v_c3', 'c3', 'KHI-4100', 'Suzuki', 'Alto VXL', 'ZIC X7 10W-40', 51352, 1790524730, 1800028730);
INSERT INTO vehicles (id, customer_id, plate, make, model, oil_grade, mileage, last_service_at, next_service_at) VALUES ('v_c4', 'c4', 'LHR-9812', 'Kia', 'Sportage AWD', 'Total Quartz 5W-30', 56227, 1781107130, 1797868730);

-- expenses
INSERT INTO expenses (id, shop_id, category, amount, note, created_at) VALUES ('e1', 'shop_cargeek', 'Rent', 45000, 'Shop rent', 1797695930);
INSERT INTO expenses (id, shop_id, category, amount, note, created_at) VALUES ('e2', 'shop_cargeek', 'Utilities', 12000, 'Electricity', 1797695930);
INSERT INTO expenses (id, shop_id, category, amount, note, created_at) VALUES ('e3', 'shop_cargeek', 'Salaries', 80000, 'Staff', 1797695930);

import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  real,
} from "drizzle-orm/sqlite-core";

/* ----------------------------------------------------------------
   Oilpeaks schema (SQLite via Drizzle).
   Multi-tenant ready: everything hangs off a shop. Written with
   portable column types so it can move to Postgres later.
------------------------------------------------------------------ */

export const shops = sqliteTable("shops", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  brand: text("brand").notNull().default("Oilpeaks"),
  phone: text("phone"),
  messagingCredits: real("messaging_credits").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  role: text("role").notNull().default("manager"), // manager | cashier | mechanic
});

export const customers = sqliteTable("customers", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  mobile: text("mobile"),
  email: text("email"),
  address: text("address"),
  khataBalance: real("khata_balance").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const vehicles = sqliteTable("vehicles", {
  id: text("id").primaryKey(),
  customerId: text("customer_id")
    .notNull()
    .references(() => customers.id),
  plate: text("plate").notNull(),
  make: text("make"),
  model: text("model"),
  oilGrade: text("oil_grade"),
  mileage: integer("mileage"),
  lastServiceAt: integer("last_service_at", { mode: "timestamp" }),
  nextServiceAt: integer("next_service_at", { mode: "timestamp" }),
});

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  pack: text("pack"),
  kind: text("kind").notNull().default("oil"), // oil|filter|service|wash|accessory
  isService: integer("is_service", { mode: "boolean" }).notNull().default(false),
  price: real("price").notNull(),
  cost: real("cost").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(0),
});

export const invoices = sqliteTable("invoices", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  number: text("number").notNull(),
  customerId: text("customer_id").references(() => customers.id),
  vehicleId: text("vehicle_id").references(() => vehicles.id),
  customerName: text("customer_name"), // snapshot (walk-in or registered)
  subtotal: real("subtotal").notNull(),
  discount: real("discount").notNull().default(0),
  total: real("total").notNull(),
  paymentType: text("payment_type").notNull().default("cash"), // cash | khata
  amountReceived: real("amount_received").notNull().default(0),
  remaining: real("remaining").notNull().default(0),
  promissoryDate: integer("promissory_date", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const invoiceItems = sqliteTable("invoice_items", {
  id: text("id").primaryKey(),
  invoiceId: text("invoice_id")
    .notNull()
    .references(() => invoices.id),
  productId: text("product_id").references(() => products.id),
  name: text("name").notNull(),
  price: real("price").notNull(),
  quantity: integer("quantity").notNull(),
  amount: real("amount").notNull(),
});

export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  category: text("category").notNull(),
  amount: real("amount").notNull(),
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export type Shop = typeof shops.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type Expense = typeof expenses.$inferSelect;

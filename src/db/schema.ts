import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

/* ----------------------------------------------------------------
   Oilpeaks schema (PostgreSQL via Drizzle — Neon in production).
   Multi-tenant: everything hangs off a shop.
------------------------------------------------------------------ */

export const shops = pgTable("shops", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  brand: text("brand").notNull().default("Oilpeaks"),
  phone: text("phone"),
  messagingCredits: doublePrecision("messaging_credits").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("manager"), // manager | cashier | mechanic
});

export const customers = pgTable("customers", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  mobile: text("mobile"),
  email: text("email"),
  address: text("address"),
  khataBalance: doublePrecision("khata_balance").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const vehicles = pgTable("vehicles", {
  id: text("id").primaryKey(),
  customerId: text("customer_id")
    .notNull()
    .references(() => customers.id),
  plate: text("plate").notNull(),
  make: text("make"),
  model: text("model"),
  oilGrade: text("oil_grade"),
  mileage: integer("mileage"),
  lastServiceAt: timestamp("last_service_at", { withTimezone: true }),
  nextServiceAt: timestamp("next_service_at", { withTimezone: true }),
});

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  pack: text("pack"),
  kind: text("kind").notNull().default("oil"), // oil|filter|service|wash|accessory
  isService: boolean("is_service").notNull().default(false),
  price: doublePrecision("price").notNull(),
  cost: doublePrecision("cost").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(0),
});

export const invoices = pgTable("invoices", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  number: text("number").notNull(),
  customerId: text("customer_id").references(() => customers.id),
  vehicleId: text("vehicle_id").references(() => vehicles.id),
  customerName: text("customer_name"),
  subtotal: doublePrecision("subtotal").notNull(),
  discount: doublePrecision("discount").notNull().default(0),
  total: doublePrecision("total").notNull(),
  paymentType: text("payment_type").notNull().default("cash"), // cash | khata
  amountReceived: doublePrecision("amount_received").notNull().default(0),
  remaining: doublePrecision("remaining").notNull().default(0),
  promissoryDate: timestamp("promissory_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const invoiceItems = pgTable("invoice_items", {
  id: text("id").primaryKey(),
  invoiceId: text("invoice_id")
    .notNull()
    .references(() => invoices.id),
  productId: text("product_id").references(() => products.id),
  name: text("name").notNull(),
  price: doublePrecision("price").notNull(),
  quantity: integer("quantity").notNull(),
  amount: doublePrecision("amount").notNull(),
});

export const expenses = pgTable("expenses", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  category: text("category").notNull(),
  amount: doublePrecision("amount").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// keep a reference so `sql` import is always used across dialects
export const _now = sql`now()`;

export type Shop = typeof shops.$inferSelect;
export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type Expense = typeof expenses.$inferSelect;

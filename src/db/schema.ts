import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  index,
  uniqueIndex,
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
  address: text("address"),
  ntn: text("ntn"),
  logoUrl: text("logo_url"),
  bayCount: integer("bay_count").notNull().default(3),
  // Sales tax / GST percent applied to invoices (0 = none). Footer text printed
  // at the bottom of every receipt (warranty, thank-you, terms…).
  taxPercent: doublePrecision("tax_percent").notNull().default(0),
  receiptFooter: text("receipt_footer"),
  messagingCredits: doublePrecision("messaging_credits").notNull().default(0),
  // Platform fields, managed by the super-admin (not the shop):
  status: text("status").notNull().default("active"), // active | suspended
  plan: text("plan").notNull().default("free"), // free | basic | pro | …
  subStatus: text("sub_status").notNull().default("trial"), // trial | active | expired
  subUntil: timestamp("sub_until", { withTimezone: true }), // paid/trial valid through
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
  emailVerified: boolean("email_verified").notNull().default(false),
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
}, (t) => [index("customers_shop_idx").on(t.shopId)]);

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
}, (t) => [index("vehicles_customer_idx").on(t.customerId)]);

// Shop-defined product categories (replaces the old hardcoded "kind" list).
export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  isService: boolean("is_service").notNull().default(false), // services have no stock/cost
  sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [index("categories_shop_idx").on(t.shopId)]);

// Shop-defined product brands (Shell, Total, ZIC, Suzuki, …).
export const brands = pgTable("brands", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
}, (t) => [index("brands_shop_idx").on(t.shopId)]);

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  pack: text("pack"),
  kind: text("kind").notNull().default("oil"), // legacy slug; kept in step with the category name
  categoryId: text("category_id").references(() => categories.id),
  brandId: text("brand_id").references(() => brands.id),
  isService: boolean("is_service").notNull().default(false),
  price: doublePrecision("price").notNull(),
  cost: doublePrecision("cost").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(0),
}, (t) => [
  index("products_shop_idx").on(t.shopId),
  index("products_category_idx").on(t.categoryId),
]);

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
  tax: doublePrecision("tax").notNull().default(0),
  total: doublePrecision("total").notNull(),
  paymentType: text("payment_type").notNull().default("cash"), // cash | khata
  amountReceived: doublePrecision("amount_received").notNull().default(0),
  remaining: doublePrecision("remaining").notNull().default(0),
  promissoryDate: timestamp("promissory_date", { withTimezone: true }),
  // Client-generated id for idempotency: a double-tap / retry with the same
  // ref returns the first invoice instead of creating a duplicate sale.
  clientRef: text("client_ref"),
  voidedAt: timestamp("voided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [
  index("invoices_shop_idx").on(t.shopId),
  index("invoices_shop_created_idx").on(t.shopId, t.createdAt),
  index("invoices_customer_idx").on(t.customerId),
  uniqueIndex("invoices_shop_client_ref_idx").on(t.shopId, t.clientRef),
]);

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
  // The product's cost at the moment of sale, so historical profit stays exact
  // even if the product's cost price changes later. 0 for services / old rows.
  unitCost: doublePrecision("unit_cost").notNull().default(0),
}, (t) => [
  index("invoice_items_invoice_idx").on(t.invoiceId),
  index("invoice_items_product_idx").on(t.productId),
]);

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
}, (t) => [index("expenses_shop_idx").on(t.shopId)]);

export const suppliers = pgTable("suppliers", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  name: text("name").notNull(),
  mobile: text("mobile"),
  note: text("note"),
  // What the shop currently owes this supplier (udhaar). Increases when a
  // purchase is booked unpaid; decreases when the shop pays the supplier.
  payableBalance: doublePrecision("payable_balance").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [index("suppliers_shop_idx").on(t.shopId)]);

// A stock-in: goods received from a supplier. Increases product stock and,
// when not fully paid, the supplier's payable balance.
export const purchases = pgTable("purchases", {
  id: text("id").primaryKey(),
  shopId: text("shop_id").notNull().references(() => shops.id),
  supplierId: text("supplier_id").references(() => suppliers.id),
  reference: text("reference"), // supplier's bill/invoice number
  total: doublePrecision("total").notNull().default(0),
  amountPaid: doublePrecision("amount_paid").notNull().default(0),
  remaining: doublePrecision("remaining").notNull().default(0),
  note: text("note"),
  voidedAt: timestamp("voided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("purchases_shop_idx").on(t.shopId, t.createdAt)]);

export const purchaseItems = pgTable("purchase_items", {
  id: text("id").primaryKey(),
  purchaseId: text("purchase_id").notNull().references(() => purchases.id),
  productId: text("product_id").references(() => products.id),
  name: text("name").notNull(),
  qty: integer("qty").notNull(),
  cost: doublePrecision("cost").notNull(),
  lineTotal: doublePrecision("line_total").notNull(),
}, (t) => [index("purchase_items_purchase_idx").on(t.purchaseId)]);

// A payment the shop made to a supplier, clearing part of the payable.
export const supplierPayments = pgTable("supplier_payments", {
  id: text("id").primaryKey(),
  shopId: text("shop_id").notNull().references(() => shops.id),
  supplierId: text("supplier_id").notNull().references(() => suppliers.id),
  amount: doublePrecision("amount").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("supplier_payments_shop_idx").on(t.shopId, t.supplierId)]);

// A khata repayment from a customer (ledger of what they've paid down, when).
export const khataPayments = pgTable("khata_payments", {
  id: text("id").primaryKey(),
  shopId: text("shop_id").notNull().references(() => shops.id),
  customerId: text("customer_id").notNull().references(() => customers.id),
  amount: doublePrecision("amount").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("khata_payments_shop_idx").on(t.shopId, t.customerId)]);

// A subscription payment a shop made to the platform (super-admin ledger).
export const shopPayments = pgTable("shop_payments", {
  id: text("id").primaryKey(),
  shopId: text("shop_id").notNull().references(() => shops.id),
  amount: doublePrecision("amount").notNull(),
  method: text("method").notNull().default("cash"), // cash | bank | jazzcash | easypaisa | other
  note: text("note"),
  periodEnd: timestamp("period_end", { withTimezone: true }), // subscription extended through
  paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
  recordedBy: text("recorded_by"), // admin who logged it
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("shop_payments_shop_idx").on(t.shopId, t.paidAt)]);

// Platform-wide announcement the super-admin broadcasts to every shop.
export const announcements = pgTable("announcements", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  level: text("level").notNull().default("info"), // info | warning | critical
  active: boolean("active").notNull().default(true),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("announcements_active_idx").on(t.active, t.createdAt)]);

// Stored full-data snapshots (automatic daily + manual), kept so the owner can
// roll back to a recent point without having downloaded a file. payload is the
// JSON produced by buildBackup(); only the last few per shop are retained.
export const backups = pgTable("backups", {
  id: text("id").primaryKey(),
  shopId: text("shop_id").notNull().references(() => shops.id),
  kind: text("kind").notNull().default("auto"), // auto | manual
  payload: text("payload").notNull(),
  summary: text("summary"), // JSON string of row counts, for quick display
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("backups_shop_idx").on(t.shopId, t.createdAt)]);
export type Backup = typeof backups.$inferSelect;

// Append-only activity log: who did which important action, and when.
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(),
  shopId: text("shop_id").notNull().references(() => shops.id),
  userId: text("user_id"),
  userName: text("user_name"),
  action: text("action").notNull(), // e.g. sale.create | sale.void | purchase.void | khata.payment
  entity: text("entity"), // human reference, e.g. invoice number or supplier name
  detail: text("detail"), // short human description
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("audit_log_shop_idx").on(t.shopId, t.createdAt)]);

// A car currently occupying a service bay (live tracker on the dashboard).
export const baySessions = pgTable("bay_sessions", {
  id: text("id").primaryKey(),
  shopId: text("shop_id")
    .notNull()
    .references(() => shops.id),
  bayNo: integer("bay_no").notNull(),
  customerId: text("customer_id").references(() => customers.id),
  label: text("label").notNull(), // plate or customer name shown on the bay
  note: text("note"),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [index("bay_sessions_shop_idx").on(t.shopId)]);

// One-time codes emailed for signup verification and password reset. We store
// only the SHA-256 of the 6-digit code; it is single-use (used_at), short-lived
// (expires_at), and attempt-capped.
export const emailOtps = pgTable("email_otps", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  purpose: text("purpose").notNull(), // "signup" | "reset"
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("email_otps_lookup_idx").on(t.email, t.purpose)]);

// One row per auth attempt (login/signup), used for rate limiting. Keyed by a
// bucket like "login:user@x" or "ip:1.2.3.4"; old rows are pruned on write.
export const authAttempts = pgTable("auth_attempts", {
  id: text("id").primaryKey(),
  bucket: text("bucket").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [index("auth_attempts_bucket_idx").on(t.bucket, t.createdAt)]);

// keep a reference so `sql` import is always used across dialects
export const _now = sql`now()`;

export type Shop = typeof shops.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type BaySession = typeof baySessions.$inferSelect;
export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type AuthAttempt = typeof authAttempts.$inferSelect;
export type EmailOtp = typeof emailOtps.$inferSelect;
export type Purchase = typeof purchases.$inferSelect;
export type PurchaseItem = typeof purchaseItems.$inferSelect;
export type SupplierPayment = typeof supplierPayments.$inferSelect;
export type KhataPayment = typeof khataPayments.$inferSelect;
export type ShopPayment = typeof shopPayments.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;

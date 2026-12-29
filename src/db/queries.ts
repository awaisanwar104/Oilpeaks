import "server-only";
import { and, desc, eq, gte, lte, asc, or, ilike, isNull, sql } from "drizzle-orm";
import { db } from "./index";
import { collectedFromSales } from "@/lib/money";
import {
  shops,
  products,
  categories,
  brands,
  customers,
  vehicles,
  invoices,
  invoiceItems,
  expenses,
  suppliers,
  baySessions,
  purchases,
  purchaseItems,
  auditLog,
  announcements,
} from "./schema";
import { requireShopId } from "@/lib/auth";

function startOfTodaySec() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return Math.floor(d.getTime() / 1000);
}

export async function getShop() {
  const SHOP_ID = await requireShopId();
  const [s] = await db.select().from(shops).where(eq(shops.id, SHOP_ID));
  return s;
}

export async function getCatalog() {
  const SHOP_ID = await requireShopId();
  return db
    .select()
    .from(products)
    .where(eq(products.shopId, SHOP_ID))
    .orderBy(asc(products.kind), asc(products.name));
}

export async function getCustomersWithVehicles() {
  const SHOP_ID = await requireShopId();
  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      mobile: customers.mobile,
      khataBalance: customers.khataBalance,
      vehicleId: vehicles.id,
      plate: vehicles.plate,
      make: vehicles.make,
      model: vehicles.model,
      oilGrade: vehicles.oilGrade,
      lastServiceAt: vehicles.lastServiceAt,
    })
    .from(customers)
    .leftJoin(vehicles, eq(vehicles.customerId, customers.id))
    .where(eq(customers.shopId, SHOP_ID));
  return rows;
}

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;

export async function getDashboard() {
  const SHOP_ID = await requireShopId();
  const todaySec = startOfTodaySec();

  // Independent queries run in parallel — on the Neon HTTP driver each query
  // is its own round trip, so sequential awaits are the main source of lag.
  const [todays, prods, veh, pendingRows, shopRow, recentCustomers, bayRows, supplierRows, outstandingKhata] =
    await Promise.all([
      db
        .select()
        .from(invoices)
        .where(and(eq(invoices.shopId, SHOP_ID), isNull(invoices.voidedAt), gte(invoices.createdAt, new Date(todaySec * 1000)))),
      db.select().from(products).where(eq(products.shopId, SHOP_ID)),
      db
        .select({
          cid: customers.id,
          customer: customers.name,
          mobile: customers.mobile,
          khataBalance: customers.khataBalance,
          plate: vehicles.plate,
          make: vehicles.make,
          model: vehicles.model,
          oilGrade: vehicles.oilGrade,
          nextServiceAt: vehicles.nextServiceAt,
          lastServiceAt: vehicles.lastServiceAt,
          vid: vehicles.id,
        })
        .from(vehicles)
        .innerJoin(customers, eq(vehicles.customerId, customers.id))
        .where(eq(customers.shopId, SHOP_ID))
        .orderBy(asc(vehicles.nextServiceAt)),
      db
        .select({
          c: sql<number>`count(*)`,
          outstanding: sql<number>`coalesce(sum(${customers.khataBalance}), 0)`,
        })
        .from(customers)
        .where(and(eq(customers.shopId, SHOP_ID), sql`${customers.khataBalance} > 0`)),
      db.select().from(shops).where(eq(shops.id, SHOP_ID)).limit(1),
      db
        .select()
        .from(customers)
        .where(eq(customers.shopId, SHOP_ID))
        .orderBy(desc(customers.createdAt))
        .limit(50),
      db
        .select()
        .from(baySessions)
        .where(eq(baySessions.shopId, SHOP_ID))
        .orderBy(asc(baySessions.bayNo)),
      db
        .select()
        .from(suppliers)
        .where(eq(suppliers.shopId, SHOP_ID))
        .orderBy(asc(suppliers.name)),
      khataOutstanding(SHOP_ID),
    ]);

  const todaySales = todays.reduce((s, i) => s + i.total, 0);
  const collected = todays.reduce((s, i) => s + i.amountReceived, 0);
  const creditToday = todays.reduce((s, i) => s + i.remaining, 0);
  const vehiclesServiced = todays.length;

  const lowStock = prods
    .filter((p) => !p.isService && p.stock < p.minStock)
    .sort((a, b) => a.stock - b.stock);

  const now = Date.now();
  const weekAhead = now + 7 * 86400_000;
  const dueReminders = veh.filter(
    (v) => v.nextServiceAt && v.nextServiceAt.getTime() <= weekAhead,
  ).length;

  const pendingKhata = Number(pendingRows[0].c);

  // First (soonest-service) vehicle per customer, for the schedule rows.
  const vehByCustomer = new Map<string, (typeof veh)[number]>();
  for (const v of veh) {
    if (v.cid && !vehByCustomer.has(v.cid)) vehByCustomer.set(v.cid, v);
  }
  const schedule = recentCustomers.map((c) => {
    const v = vehByCustomer.get(c.id);
    return {
      cid: c.id,
      customer: c.name,
      mobile: c.mobile,
      createdAt: c.createdAt,
      plate: v?.plate ?? null,
      make: v?.make ?? null,
      model: v?.model ?? null,
      oilGrade: v?.oilGrade ?? null,
      nextServiceAt: v?.nextServiceAt ?? null,
      lastServiceAt: v?.lastServiceAt ?? null,
      vid: v?.vid ?? null,
    };
  });

  const bayCount = shopRow[0]?.bayCount ?? 3;
  const shopName = shopRow[0]?.name ?? "Oilpeaks";

  return {
    kpis: {
      todaySales,
      collected,
      creditToday,
      vehiclesServiced,
      dueReminders,
      lowStockCount: lowStock.length,
    },
    lowStock,
    schedule,
    pendingKhata,
    outstandingKhata,
    bayCount,
    shopName,
    baySessions: bayRows,
    customers: recentCustomers.map((c) => ({
      id: c.id,
      name: c.name,
      mobile: c.mobile,
      plate: vehByCustomer.get(c.id)?.plate ?? null,
    })),
    suppliers: supplierRows,
    products: prods.map((p) => ({
      id: p.id,
      name: p.name,
      pack: p.pack,
      stock: p.stock,
      isService: p.isService,
    })),
  };
}

export async function recentInvoices(limit = 20) {
  const SHOP_ID = await requireShopId();
  return db
    .select()
    .from(invoices)
    .where(eq(invoices.shopId, SHOP_ID))
    .orderBy(desc(invoices.createdAt))
    .limit(limit);
}

export type InvoiceFilters = { query?: string; from?: string; to?: string };

/** Live khata outstanding for a shop = balances owed by customers with a record
 *  PLUS unpaid khata billed to a "Walk-in" (no linked customer — that debt lives
 *  only on the invoice). Used everywhere so every page's figures reconcile. */
async function khataOutstanding(shopId: string): Promise<number> {
  const [custRow, walkinRow] = await Promise.all([
    db
      .select({ o: sql<number>`coalesce(sum(${customers.khataBalance}), 0)` })
      .from(customers)
      .where(and(eq(customers.shopId, shopId), sql`${customers.khataBalance} > 0`))
      .then((r) => r[0]),
    db
      .select({ o: sql<number>`coalesce(sum(${invoices.remaining}), 0)` })
      .from(invoices)
      .where(
        and(
          eq(invoices.shopId, shopId),
          eq(invoices.paymentType, "khata"),
          isNull(invoices.voidedAt),
          sql`${invoices.customerId} is null`,
          sql`${invoices.remaining} > 0`,
        ),
      )
      .then((r) => r[0]),
  ]);
  return Number(custRow?.o ?? 0) + Number(walkinRow?.o ?? 0);
}

function invoiceWhere(shopId: string, f: InvoiceFilters) {
  // Voided (returned) sales are reversed everywhere, so they never appear in the
  // Incomes list or its totals. The receipt URL still resolves (with a banner).
  const conds = [eq(invoices.shopId, shopId), isNull(invoices.voidedAt)];
  const q = f.query?.trim();
  if (q) {
    conds.push(or(ilike(invoices.customerName, `%${q}%`), ilike(invoices.number, `%${q}%`))!);
  }
  if (f.from) conds.push(gte(invoices.createdAt, new Date(`${f.from}T00:00:00`)));
  if (f.to) conds.push(lte(invoices.createdAt, new Date(`${f.to}T23:59:59.999`)));
  return and(...conds);
}

/** One page of invoices, newest first, with the customer's live khata balance
 *  (so the table can show a real Paid/Unpaid status). Supports name/date filters. */
export async function invoicesPage(limit: number, offset: number, filters: InvoiceFilters = {}) {
  const SHOP_ID = await requireShopId();
  return db
    .select({
      id: invoices.id,
      number: invoices.number,
      customerName: invoices.customerName,
      customerId: invoices.customerId,
      total: invoices.total,
      paymentType: invoices.paymentType,
      amountReceived: invoices.amountReceived,
      remaining: invoices.remaining,
      createdAt: invoices.createdAt,
      custKhata: customers.khataBalance,
    })
    .from(invoices)
    .leftJoin(customers, eq(invoices.customerId, customers.id))
    .where(invoiceWhere(SHOP_ID, filters))
    .orderBy(desc(invoices.createdAt))
    .limit(limit)
    .offset(Math.max(0, offset));
}

/** Totals across invoices (so stat cards stay correct while paginating/filtering). */
export async function invoiceTotals(filters: InvoiceFilters = {}) {
  const SHOP_ID = await requireShopId();
  const [row, onKhata] = await Promise.all([
    db
      .select({
        count: sql<number>`count(*)`,
        total: sql<number>`coalesce(sum(${invoices.total}), 0)`,
      })
      .from(invoices)
      .where(invoiceWhere(SHOP_ID, filters))
      .then((r) => r[0]),
    khataOutstanding(SHOP_ID),
  ]);
  const total = Number(row.total);
  // Every rupee of sales is either still owed on khata or has been collected
  // (at the till, or later when a khata balance is cleared). So "Collected" is
  // simply sales minus what's still outstanding — this reconciles the cards and
  // reflects khata repayments that the invoice's frozen amountReceived misses.
  const collected = collectedFromSales(total, onKhata);
  return {
    count: Number(row.count),
    total,
    collected,
    onKhata,
  };
}

/** Headline numbers for the Reports page over an optional date range:
 *  sales + collected + khata (from invoiceTotals), plus expenses and stock-in
 *  (purchases) in the same window. Voided sales/purchases are excluded. */
export async function getReportSummary(filters: InvoiceFilters = {}) {
  const SHOP_ID = await requireShopId();
  const fromD = filters.from ? new Date(`${filters.from}T00:00:00`) : null;
  const toD = filters.to ? new Date(`${filters.to}T23:59:59.999`) : null;

  const expConds = [eq(expenses.shopId, SHOP_ID)];
  if (fromD) expConds.push(gte(expenses.createdAt, fromD));
  if (toD) expConds.push(lte(expenses.createdAt, toD));

  const purConds = [eq(purchases.shopId, SHOP_ID), isNull(purchases.voidedAt)];
  if (fromD) purConds.push(gte(purchases.createdAt, fromD));
  if (toD) purConds.push(lte(purchases.createdAt, toD));

  const [sales, expRow, purRow] = await Promise.all([
    invoiceTotals(filters),
    db
      .select({ total: sql<number>`coalesce(sum(${expenses.amount}),0)`, count: sql<number>`count(*)` })
      .from(expenses)
      .where(and(...expConds))
      .then((r) => r[0]),
    db
      .select({ total: sql<number>`coalesce(sum(${purchases.total}),0)`, count: sql<number>`count(*)` })
      .from(purchases)
      .where(and(...purConds))
      .then((r) => r[0]),
  ]);

  const expensesTotal = Number(expRow?.total ?? 0);
  return {
    sales: sales.total,
    collected: sales.collected,
    onKhata: sales.onKhata,
    invoiceCount: sales.count,
    expenses: expensesTotal,
    expenseCount: Number(expRow?.count ?? 0),
    purchases: Number(purRow?.total ?? 0),
    purchaseCount: Number(purRow?.count ?? 0),
    // Rough cash profit for the window: money actually collected minus expenses.
    net: sales.collected - expensesTotal,
  };
}

/** Active platform announcements shown to every shop, newest first. */
export async function getActiveAnnouncements() {
  return db
    .select({
      id: announcements.id,
      title: announcements.title,
      body: announcements.body,
      level: announcements.level,
    })
    .from(announcements)
    .where(eq(announcements.active, true))
    .orderBy(desc(announcements.createdAt))
    .limit(5);
}

/** Recent activity-log entries for this shop, newest first. */
export async function getAuditLog(limit = 200) {
  const SHOP_ID = await requireShopId();
  return db
    .select({
      id: auditLog.id,
      userName: auditLog.userName,
      action: auditLog.action,
      entity: auditLog.entity,
      detail: auditLog.detail,
      createdAt: auditLog.createdAt,
    })
    .from(auditLog)
    .where(eq(auditLog.shopId, SHOP_ID))
    .orderBy(desc(auditLog.createdAt))
    .limit(Math.min(Math.max(limit, 1), 500));
}

export async function getProducts() {
  const SHOP_ID = await requireShopId();
  return db
    .select()
    .from(products)
    .where(eq(products.shopId, SHOP_ID))
    .orderBy(asc(products.kind), asc(products.name));
}

export async function getCategories() {
  const SHOP_ID = await requireShopId();
  return db
    .select()
    .from(categories)
    .where(eq(categories.shopId, SHOP_ID))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getBrands() {
  const SHOP_ID = await requireShopId();
  return db
    .select()
    .from(brands)
    .where(eq(brands.shopId, SHOP_ID))
    .orderBy(asc(brands.name));
}

/** Profit for a period: revenue (sales, voided excluded) minus cost of goods
 *  sold (sold items × cost; services cost 0) minus expenses.
 *  COGS uses the cost snapshotted on the invoice item at sale time, falling
 *  back to the product's current cost for items sold before snapshots existed
 *  (unit_cost = 0), so historical profit stays exact going forward. */
export async function getProfitSummary(filters: InvoiceFilters = {}) {
  const SHOP_ID = await requireShopId();
  const fromD = filters.from ? new Date(`${filters.from}T00:00:00`) : null;
  const toD = filters.to ? new Date(`${filters.to}T23:59:59.999`) : null;

  const expConds = [eq(expenses.shopId, SHOP_ID)];
  if (fromD) expConds.push(gte(expenses.createdAt, fromD));
  if (toD) expConds.push(lte(expenses.createdAt, toD));

  const [sales, cogsRow, expRow] = await Promise.all([
    invoiceTotals(filters),
    db
      .select({
        cogs: sql<number>`coalesce(sum(${invoiceItems.quantity} * coalesce(nullif(${invoiceItems.unitCost}, 0), ${products.cost}, 0)), 0)`,
      })
      .from(invoiceItems)
      .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .leftJoin(products, eq(invoiceItems.productId, products.id))
      .where(invoiceWhere(SHOP_ID, filters))
      .then((r) => r[0]),
    db
      .select({ total: sql<number>`coalesce(sum(${expenses.amount}),0)`, count: sql<number>`count(*)` })
      .from(expenses)
      .where(and(...expConds))
      .then((r) => r[0]),
  ]);

  const revenue = sales.total;
  const cogs = Number(cogsRow?.cogs ?? 0);
  const expensesTotal = Number(expRow?.total ?? 0);
  const grossProfit = revenue - cogs;
  return {
    revenue,
    cogs,
    grossProfit,
    expenses: expensesTotal,
    expenseCount: Number(expRow?.count ?? 0),
    invoiceCount: sales.count,
    netProfit: grossProfit - expensesTotal,
  };
}

export async function getExpenses() {
  const SHOP_ID = await requireShopId();
  return db
    .select()
    .from(expenses)
    .where(eq(expenses.shopId, SHOP_ID))
    .orderBy(desc(expenses.createdAt));
}

export async function getKhataCustomers() {
  const SHOP_ID = await requireShopId();
  return db
    .select({
      id: customers.id,
      name: customers.name,
      mobile: customers.mobile,
      khataBalance: customers.khataBalance,
      plate: vehicles.plate,
      make: vehicles.make,
      model: vehicles.model,
      lastServiceAt: vehicles.lastServiceAt,
    })
    .from(customers)
    .leftJoin(vehicles, eq(vehicles.customerId, customers.id))
    .where(eq(customers.shopId, SHOP_ID))
    .orderBy(desc(customers.khataBalance));
}

export async function getAnalytics() {
  const SHOP_ID = await requireShopId();
  const inv = await db
    .select()
    .from(invoices)
    .where(and(eq(invoices.shopId, SHOP_ID), isNull(invoices.voidedAt)))
    .orderBy(desc(invoices.createdAt));

  const totalSales = inv.reduce((s, i) => s + i.total, 0);
  // Outstanding Khata = customer balances still owed PLUS unpaid walk-in khata
  // (same reconciling definition the Incomes page uses). Collected is then just
  // sales minus what's still outstanding, so it counts later khata repayments.
  const outstanding = await khataOutstanding(SHOP_ID);
  const totalCollected = collectedFromSales(totalSales, outstanding);

  const items = await db
    .select({
      productId: invoiceItems.productId,
      name: invoiceItems.name,
      qty: sql<number>`sum(${invoiceItems.quantity})`,
      revenue: sql<number>`sum(${invoiceItems.amount})`,
    })
    .from(invoiceItems)
    .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
    .where(and(eq(invoices.shopId, SHOP_ID), isNull(invoices.voidedAt)))
    .groupBy(invoiceItems.productId, invoiceItems.name)
    .orderBy(sql`sum(${invoiceItems.amount}) desc`)
    .limit(6);

  const exp = await db
    .select({ total: sql<number>`coalesce(sum(${expenses.amount}),0)` })
    .from(expenses)
    .where(eq(expenses.shopId, SHOP_ID));
  const totalExpenses = Number(exp[0]?.total ?? 0);

  return {
    invoiceCount: inv.length,
    totalSales,
    totalCollected,
    outstanding,
    totalExpenses,
    topProducts: items.map((i) => ({
      name: i.name,
      qty: Number(i.qty),
      revenue: Number(i.revenue),
    })),
    recent: inv.slice(0, 8),
  };
}

/**
 * Public, unauthenticated receipt lookup by invoice id (UUID).
 * Used by the shareable /receipt/[id] page so a customer can open the link
 * from WhatsApp without signing in. The id is an unguessable UUID.
 */
export async function getReceipt(invoiceId: string) {
  const [inv] = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1);
  if (!inv) return null;
  const [shop] = await db.select().from(shops).where(eq(shops.id, inv.shopId)).limit(1);
  const items = await db
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoiceId));
  return { invoice: inv, shop: shop ?? null, items };
}

/** All suppliers for the shop (for the Suppliers page). */
export async function getSuppliers() {
  const SHOP_ID = await requireShopId();
  return db
    .select()
    .from(suppliers)
    .where(eq(suppliers.shopId, SHOP_ID))
    .orderBy(asc(suppliers.name));
}

// Recent stock-in purchases, newest first, with supplier name and item count.
export async function getPurchases(limit = 100) {
  const SHOP_ID = await requireShopId();
  return db
    .select({
      id: purchases.id,
      reference: purchases.reference,
      total: purchases.total,
      amountPaid: purchases.amountPaid,
      remaining: purchases.remaining,
      note: purchases.note,
      createdAt: purchases.createdAt,
      voidedAt: purchases.voidedAt,
      supplierId: purchases.supplierId,
      supplierName: suppliers.name,
      itemCount: sql<number>`(select count(*) from ${purchaseItems} where ${purchaseItems.purchaseId} = ${purchases.id})`,
    })
    .from(purchases)
    .leftJoin(suppliers, eq(purchases.supplierId, suppliers.id))
    .where(eq(purchases.shopId, SHOP_ID))
    .orderBy(desc(purchases.createdAt))
    .limit(limit);
}

// Every vehicle with its owner, for the service-reminders worklist. Vehicles
// with a next-service date come first (soonest first); undated ones last.
export async function getServiceReminders() {
  const SHOP_ID = await requireShopId();
  return db
    .select({
      vid: vehicles.id,
      plate: vehicles.plate,
      make: vehicles.make,
      model: vehicles.model,
      oilGrade: vehicles.oilGrade,
      mileage: vehicles.mileage,
      lastServiceAt: vehicles.lastServiceAt,
      nextServiceAt: vehicles.nextServiceAt,
      cid: customers.id,
      customer: customers.name,
      mobile: customers.mobile,
    })
    .from(vehicles)
    .innerJoin(customers, eq(vehicles.customerId, customers.id))
    .where(eq(customers.shopId, SHOP_ID))
    .orderBy(asc(vehicles.nextServiceAt), asc(customers.name));
}

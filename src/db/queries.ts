import "server-only";
import { and, desc, eq, gte, asc, sql } from "drizzle-orm";
import { db } from "./index";
import {
  shops,
  products,
  customers,
  vehicles,
  invoices,
} from "./schema";

const SHOP_ID = "shop_cargeek";

function startOfTodaySec() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return Math.floor(d.getTime() / 1000);
}

export async function getShop() {
  const [s] = await db.select().from(shops).where(eq(shops.id, SHOP_ID));
  return s;
}

export async function getCatalog() {
  return db
    .select()
    .from(products)
    .where(eq(products.shopId, SHOP_ID))
    .orderBy(asc(products.kind), asc(products.name));
}

export async function getCustomersWithVehicles() {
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
  const todaySec = startOfTodaySec();

  const todays = await db
    .select()
    .from(invoices)
    .where(and(eq(invoices.shopId, SHOP_ID), gte(invoices.createdAt, new Date(todaySec * 1000))));

  const todaySales = todays.reduce((s, i) => s + i.total, 0);
  const collected = todays.reduce((s, i) => s + i.amountReceived, 0);
  const creditToday = todays.reduce((s, i) => s + i.remaining, 0);
  const vehiclesServiced = todays.length;

  const prods = await db
    .select()
    .from(products)
    .where(eq(products.shopId, SHOP_ID));
  const lowStock = prods
    .filter((p) => !p.isService && p.stock < p.minStock)
    .sort((a, b) => a.stock - b.stock);

  const veh = await db
    .select({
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
    .orderBy(asc(vehicles.nextServiceAt));

  const now = Date.now();
  const weekAhead = now + 7 * 86400_000;
  const dueReminders = veh.filter(
    (v) => v.nextServiceAt && v.nextServiceAt.getTime() <= weekAhead,
  ).length;

  const pendingKhata = Number(
    (
      await db
        .select({ c: sql<number>`count(*)` })
        .from(customers)
        .where(
          and(eq(customers.shopId, SHOP_ID), sql`${customers.khataBalance} > 0`),
        )
    )[0].c,
  );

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
    schedule: veh.slice(0, 6),
    pendingKhata,
    bays: veh.slice(0, 2), // vehicles currently in service (demo)
  };
}

export async function recentInvoices(limit = 20) {
  return db
    .select()
    .from(invoices)
    .where(eq(invoices.shopId, SHOP_ID))
    .orderBy(desc(invoices.createdAt))
    .limit(limit);
}

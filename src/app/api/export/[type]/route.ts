import type { NextRequest } from "next/server";
import { and, asc, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { getSession } from "@/lib/auth";
import { ensureSchema } from "@/db/ensure-schema";
import {
  invoices,
  customers,
  products,
  categories,
  purchases,
  suppliers,
  expenses,
} from "@/db/schema";

// CSV export of shop data for an accountant. One route, five report types.
// Reads the session cookie (so it's dynamic) and scopes every query to the shop.

type Cell = string | number | null | undefined;

function toCsv(headers: string[], rows: Cell[][]): string {
  const esc = (v: Cell) => {
    const s = v == null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers, ...rows].map((r) => r.map(esc).join(","));
  // BOM so Excel opens Urdu/UTF-8 names correctly.
  return "\uFEFF" + lines.join("\r\n");
}

function day(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

const r2 = (n: number) => Math.round(Number(n) * 100) / 100;

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ type: string }> },
) {
  const session = await getSession();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }
  const SHOP_ID = session.shopId;
  try {
    await ensureSchema();
  } catch {
    /* best-effort */
  }

  const { type } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const from = sp.get("from") || "";
  const to = sp.get("to") || "";
  const fromD = from ? new Date(`${from}T00:00:00`) : null;
  const toD = to ? new Date(`${to}T23:59:59.999`) : null;

  let headers: string[] = [];
  let rows: Cell[][] = [];

  if (type === "sales") {
    const conds = [eq(invoices.shopId, SHOP_ID), isNull(invoices.voidedAt)];
    if (fromD) conds.push(gte(invoices.createdAt, fromD));
    if (toD) conds.push(lte(invoices.createdAt, toD));
    const data = await db
      .select({
        number: invoices.number,
        createdAt: invoices.createdAt,
        customerName: invoices.customerName,
        paymentType: invoices.paymentType,
        total: invoices.total,
        amountReceived: invoices.amountReceived,
        remaining: invoices.remaining,
      })
      .from(invoices)
      .where(and(...conds))
      .orderBy(desc(invoices.createdAt));
    headers = ["Invoice", "Date", "Customer", "Payment", "Total", "Received", "Remaining"];
    rows = data.map((i) => [
      i.number,
      day(i.createdAt as Date),
      i.customerName ?? "Walk-in",
      i.paymentType === "khata" ? "Khata" : "Cash",
      r2(i.total),
      r2(i.amountReceived),
      r2(i.remaining),
    ]);
  } else if (type === "khata") {
    const data = await db
      .select({ name: customers.name, mobile: customers.mobile, khataBalance: customers.khataBalance })
      .from(customers)
      .where(and(eq(customers.shopId, SHOP_ID)))
      .orderBy(desc(customers.khataBalance));
    headers = ["Customer", "Mobile", "Khata owed"];
    rows = data
      .filter((c) => Number(c.khataBalance) > 0)
      .map((c) => [c.name, c.mobile ?? "", r2(c.khataBalance)]);
  } else if (type === "stock") {
    const data = await db
      .select({
        name: products.name,
        pack: products.pack,
        category: categories.name,
        isService: products.isService,
        price: products.price,
        cost: products.cost,
        stock: products.stock,
        minStock: products.minStock,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.shopId, SHOP_ID))
      .orderBy(asc(products.name));
    headers = ["Product", "Pack", "Category", "Price", "Cost", "Stock", "Min stock", "Stock value (cost)"];
    rows = data.map((p) => [
      p.name,
      p.pack ?? "",
      p.category ?? "",
      r2(p.price),
      r2(p.cost),
      p.isService ? "" : p.stock,
      p.isService ? "" : p.minStock,
      p.isService ? "" : r2(Number(p.cost) * Number(p.stock)),
    ]);
  } else if (type === "purchases") {
    const conds = [eq(purchases.shopId, SHOP_ID)];
    if (fromD) conds.push(gte(purchases.createdAt, fromD));
    if (toD) conds.push(lte(purchases.createdAt, toD));
    const data = await db
      .select({
        createdAt: purchases.createdAt,
        supplier: suppliers.name,
        reference: purchases.reference,
        total: purchases.total,
        amountPaid: purchases.amountPaid,
        remaining: purchases.remaining,
        voidedAt: purchases.voidedAt,
      })
      .from(purchases)
      .leftJoin(suppliers, eq(purchases.supplierId, suppliers.id))
      .where(and(...conds))
      .orderBy(desc(purchases.createdAt));
    headers = ["Date", "Supplier", "Ref", "Total", "Paid", "Remaining", "Status"];
    rows = data.map((p) => [
      day(p.createdAt as Date),
      p.supplier ?? "",
      p.reference ?? "",
      r2(p.total),
      r2(p.amountPaid),
      r2(p.remaining),
      p.voidedAt ? "Voided" : Number(p.remaining) > 0 ? "Owing" : "Paid",
    ]);
  } else if (type === "expenses") {
    const conds = [eq(expenses.shopId, SHOP_ID)];
    if (fromD) conds.push(gte(expenses.createdAt, fromD));
    if (toD) conds.push(lte(expenses.createdAt, toD));
    const data = await db
      .select({
        createdAt: expenses.createdAt,
        category: expenses.category,
        amount: expenses.amount,
        note: expenses.note,
      })
      .from(expenses)
      .where(and(...conds))
      .orderBy(desc(expenses.createdAt));
    headers = ["Date", "Category", "Amount", "Note"];
    rows = data.map((e) => [day(e.createdAt as Date), e.category, r2(e.amount), e.note ?? ""]);
  } else {
    return new Response("Unknown report type", { status: 404 });
  }

  const csv = toCsv(headers, rows);
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="oilpeaks-${type}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

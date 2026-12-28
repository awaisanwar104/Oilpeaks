import type { NextRequest } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { getSession } from "@/lib/auth";
import { ensureSchema } from "@/db/ensure-schema";
import {
  shops,
  customers,
  vehicles,
  categories,
  brands,
  products,
  invoices,
  invoiceItems,
  expenses,
  suppliers,
  purchases,
  purchaseItems,
  supplierPayments,
  khataPayments,
} from "@/db/schema";

// Full-data backup: one JSON snapshot of everything belonging to this shop, so
// the owner can download and keep a copy off-platform. Auth is NOT included
// (no password hashes leave the system). Scoped strictly to the session's shop.

export async function GET(_req: NextRequest) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const SHOP_ID = session.shopId;
  try {
    await ensureSchema();
  } catch {
    /* best-effort */
  }

  // Parents first (gives us the ids to scope children that have no shop_id).
  const [shopRows, cats, brandRows, custs, prods, invs, exps, sups, purs] = await Promise.all([
    db.select().from(shops).where(eq(shops.id, SHOP_ID)),
    db.select().from(categories).where(eq(categories.shopId, SHOP_ID)),
    db.select().from(brands).where(eq(brands.shopId, SHOP_ID)),
    db.select().from(customers).where(eq(customers.shopId, SHOP_ID)),
    db.select().from(products).where(eq(products.shopId, SHOP_ID)),
    db.select().from(invoices).where(eq(invoices.shopId, SHOP_ID)),
    db.select().from(expenses).where(eq(expenses.shopId, SHOP_ID)),
    db.select().from(suppliers).where(eq(suppliers.shopId, SHOP_ID)),
    db.select().from(purchases).where(eq(purchases.shopId, SHOP_ID)),
  ]);

  const custIds = custs.map((c) => c.id);
  const invIds = invs.map((i) => i.id);
  const purIds = purs.map((p) => p.id);

  // Children scoped through their parents (these tables have no shop_id).
  const [vehs, invItems, purItems, supPays, khPays] = await Promise.all([
    custIds.length ? db.select().from(vehicles).where(inArray(vehicles.customerId, custIds)) : Promise.resolve([]),
    invIds.length ? db.select().from(invoiceItems).where(inArray(invoiceItems.invoiceId, invIds)) : Promise.resolve([]),
    purIds.length ? db.select().from(purchaseItems).where(inArray(purchaseItems.purchaseId, purIds)) : Promise.resolve([]),
    db.select().from(supplierPayments).where(eq(supplierPayments.shopId, SHOP_ID)),
    db.select().from(khataPayments).where(eq(khataPayments.shopId, SHOP_ID)),
  ]);

  const backup = {
    _format: "oilpeaks-backup",
    _version: 1,
    _exportedAt: new Date().toISOString(),
    shopId: SHOP_ID,
    data: {
      shop: shopRows[0] ?? null,
      categories: cats,
      brands: brandRows,
      customers: custs,
      vehicles: vehs,
      products: prods,
      invoices: invs,
      invoiceItems: invItems,
      expenses: exps,
      suppliers: sups,
      purchases: purs,
      purchaseItems: purItems,
      supplierPayments: supPays,
      khataPayments: khPays,
    },
    counts: {
      customers: custs.length,
      vehicles: vehs.length,
      products: prods.length,
      invoices: invs.length,
      invoiceItems: invItems.length,
      expenses: exps.length,
      suppliers: sups.length,
      purchases: purs.length,
      supplierPayments: supPays.length,
      khataPayments: khPays.length,
    },
  };

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(backup, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="oilpeaks-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

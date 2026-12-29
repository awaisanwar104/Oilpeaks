import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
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

export type ShopBackup = {
  _format: "oilpeaks-backup";
  _version: number;
  _exportedAt: string;
  shopId: string;
  data: Record<string, unknown>;
  counts: Record<string, number>;
};

/**
 * Build a complete, self-contained snapshot of one shop's data. Shared by the
 * manual download (/api/export/backup) and the automatic daily snapshot, so
 * both always capture exactly the same tables. Auth rows (password hashes) are
 * never included. Scoped strictly to the given shop.
 */
export async function buildBackup(shopId: string): Promise<ShopBackup> {
  // Parents first (gives us the ids to scope children that have no shop_id).
  const [shopRows, cats, brandRows, custs, prods, invs, exps, sups, purs] = await Promise.all([
    db.select().from(shops).where(eq(shops.id, shopId)),
    db.select().from(categories).where(eq(categories.shopId, shopId)),
    db.select().from(brands).where(eq(brands.shopId, shopId)),
    db.select().from(customers).where(eq(customers.shopId, shopId)),
    db.select().from(products).where(eq(products.shopId, shopId)),
    db.select().from(invoices).where(eq(invoices.shopId, shopId)),
    db.select().from(expenses).where(eq(expenses.shopId, shopId)),
    db.select().from(suppliers).where(eq(suppliers.shopId, shopId)),
    db.select().from(purchases).where(eq(purchases.shopId, shopId)),
  ]);

  const custIds = custs.map((c) => c.id);
  const invIds = invs.map((i) => i.id);
  const purIds = purs.map((p) => p.id);

  // Children scoped through their parents (these tables have no shop_id).
  const [vehs, invItems, purItems, supPays, khPays] = await Promise.all([
    custIds.length ? db.select().from(vehicles).where(inArray(vehicles.customerId, custIds)) : Promise.resolve([]),
    invIds.length ? db.select().from(invoiceItems).where(inArray(invoiceItems.invoiceId, invIds)) : Promise.resolve([]),
    purIds.length ? db.select().from(purchaseItems).where(inArray(purchaseItems.purchaseId, purIds)) : Promise.resolve([]),
    db.select().from(supplierPayments).where(eq(supplierPayments.shopId, shopId)),
    db.select().from(khataPayments).where(eq(khataPayments.shopId, shopId)),
  ]);

  return {
    _format: "oilpeaks-backup",
    _version: 1,
    _exportedAt: new Date().toISOString(),
    shopId,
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
}

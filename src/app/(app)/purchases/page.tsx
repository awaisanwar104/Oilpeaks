import { connection } from "next/server";
import { requireManagerPage } from "@/lib/auth";
import { getPurchases, getProducts, getSuppliers } from "@/db/queries";
import { PurchasesManager } from "@/components/purchases/purchases-manager";

export const instant = false;

export default async function PurchasesPage() {
  await connection();
  await requireManagerPage();
  const [rows, products, suppliers] = await Promise.all([
    getPurchases(),
    getProducts(),
    getSuppliers(),
  ]);

  return (
    <PurchasesManager
      purchases={rows.map((p) => ({
        id: p.id,
        reference: p.reference,
        total: Number(p.total),
        amountPaid: Number(p.amountPaid),
        remaining: Number(p.remaining),
        note: p.note,
        createdAt: (p.createdAt as Date).toISOString(),
        voidedAt: p.voidedAt ? (p.voidedAt as Date).toISOString() : null,
        supplierName: p.supplierName,
        itemCount: Number(p.itemCount),
      }))}
      products={products
        .filter((p) => !p.isService)
        .map((p) => ({ id: p.id, name: p.name, cost: Number(p.cost) }))}
      suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))}
    />
  );
}

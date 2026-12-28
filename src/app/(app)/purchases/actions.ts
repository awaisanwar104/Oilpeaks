"use server";

import { randomUUID } from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { purchases, purchaseItems, products, suppliers } from "@/db/schema";
import { requireShopId, assertManager } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { log } from "@/lib/logger";
import { pkr } from "@/lib/utils";

export type PurchaseResult = { ok: true; id: string } | { ok: false; error: string };

export type PurchaseDetailItem = {
  name: string;
  qty: number;
  cost: number;
  lineTotal: number;
};
export type PurchaseDetailResult =
  | { ok: true; items: PurchaseDetailItem[] }
  | { ok: false; error: string };

// Fetch a purchase's line items (what was bought), scoped to this shop.
export async function getPurchaseDetail(purchaseId: string): Promise<PurchaseDetailResult> {
  try {
    const SHOP_ID = await requireShopId();
    const [p] = await db
      .select({ id: purchases.id })
      .from(purchases)
      .where(and(eq(purchases.id, purchaseId), eq(purchases.shopId, SHOP_ID)));
    if (!p) return { ok: false, error: "Purchase not found" };

    const rows = await db
      .select({
        name: purchaseItems.name,
        qty: purchaseItems.qty,
        cost: purchaseItems.cost,
        lineTotal: purchaseItems.lineTotal,
      })
      .from(purchaseItems)
      .where(eq(purchaseItems.purchaseId, purchaseId));

    return {
      ok: true,
      items: rows.map((r) => ({
        name: r.name,
        qty: Number(r.qty),
        cost: Number(r.cost),
        lineTotal: Number(r.lineTotal),
      })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

const r2 = (n: number) => Math.round(n * 100) / 100;

// Void a purchase: reverse its effects (stock added back out, supplier payable
// reduced) and mark it voided so it's struck through in the list. Idempotent —
// an already-voided purchase can't be voided twice.
export async function voidPurchase(purchaseId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const SHOP_ID = (await assertManager()).shopId;
    const [p] = await db
      .select({
        id: purchases.id,
        supplierId: purchases.supplierId,
        reference: purchases.reference,
        total: purchases.total,
        remaining: purchases.remaining,
        voidedAt: purchases.voidedAt,
      })
      .from(purchases)
      .where(and(eq(purchases.id, purchaseId), eq(purchases.shopId, SHOP_ID)));
    if (!p) return { ok: false, error: "Purchase not found" };
    if (p.voidedAt) return { ok: false, error: "This purchase is already voided" };

    // Remove the stock this purchase had added (never below zero).
    const items = await db
      .select({ productId: purchaseItems.productId, qty: purchaseItems.qty })
      .from(purchaseItems)
      .where(eq(purchaseItems.purchaseId, purchaseId));
    for (const i of items) {
      if (!i.productId) continue;
      await db
        .update(products)
        .set({ stock: sql`GREATEST(0, ${products.stock} - ${i.qty})` })
        .where(and(eq(products.id, i.productId), eq(products.shopId, SHOP_ID)));
    }

    // Reverse the unpaid portion booked against the supplier (never below zero).
    const remaining = Number(p.remaining) || 0;
    if (p.supplierId && remaining > 0) {
      await db
        .update(suppliers)
        .set({ payableBalance: sql`GREATEST(0, ${suppliers.payableBalance} - ${remaining})` })
        .where(and(eq(suppliers.id, p.supplierId), eq(suppliers.shopId, SHOP_ID)));
    }

    await db
      .update(purchases)
      .set({ voidedAt: new Date() })
      .where(and(eq(purchases.id, purchaseId), eq(purchases.shopId, SHOP_ID)));

    revalidate();
    await recordAudit("purchase.void", {
      entity: p.reference || "Purchase",
      detail: `${pkr(Number(p.total))} reversed`,
    });
    log.info("purchase_voided", { shopId: SHOP_ID, purchaseId });
    return { ok: true };
  } catch (e) {
    log.error("purchase_void_failed", e);
    return { ok: false, error: e instanceof Error ? e.message : "Failed to void purchase" };
  }
}

function revalidate() {
  revalidatePath("/purchases");
  revalidatePath("/suppliers");
  revalidatePath("/products");
  revalidatePath("/dashboard");
}

export type NewPurchaseItem = {
  productId?: string | null;
  name: string;
  qty: number;
  cost: number;
};

export async function createPurchase(input: {
  supplierId?: string | null;
  reference?: string | null;
  note?: string | null;
  amountPaid?: number;
  items: NewPurchaseItem[];
}): Promise<PurchaseResult> {
  try {
    const SHOP_ID = await requireShopId();

    const items = (input.items || [])
      .map((i) => ({
        productId: i.productId || null,
        name: (i.name || "").trim(),
        qty: Math.floor(Number(i.qty) || 0),
        cost: r2(Number(i.cost) || 0),
      }))
      .filter((i) => i.name && i.qty > 0);

    if (items.length === 0)
      return { ok: false, error: "Add at least one item with a quantity" };

    const supplierId = input.supplierId || null;
    if (supplierId) {
      const [s] = await db
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(and(eq(suppliers.id, supplierId), eq(suppliers.shopId, SHOP_ID)));
      if (!s) return { ok: false, error: "Supplier not found" };
    }

    const total = r2(items.reduce((sum, i) => sum + i.qty * i.cost, 0));
    const amountPaid = Math.min(Math.max(0, r2(Number(input.amountPaid) || 0)), total);
    const remaining = r2(total - amountPaid);

    const purchaseId = randomUUID();
    await db.insert(purchases).values({
      id: purchaseId,
      shopId: SHOP_ID,
      supplierId,
      reference: input.reference?.trim() || null,
      total,
      amountPaid,
      remaining,
      note: input.note?.trim() || null,
    });

    await db.insert(purchaseItems).values(
      items.map((i) => ({
        id: randomUUID(),
        purchaseId,
        productId: i.productId,
        name: i.name,
        qty: i.qty,
        cost: i.cost,
        lineTotal: r2(i.qty * i.cost),
      })),
    );

    // Increase stock and refresh cost for each linked product (scoped to shop).
    for (const i of items) {
      if (!i.productId) continue;
      await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${i.qty}`, cost: i.cost })
        .where(and(eq(products.id, i.productId), eq(products.shopId, SHOP_ID)));
    }

    // Book the unpaid portion as a payable to the supplier.
    if (supplierId && remaining > 0) {
      await db
        .update(suppliers)
        .set({ payableBalance: sql`${suppliers.payableBalance} + ${remaining}` })
        .where(and(eq(suppliers.id, supplierId), eq(suppliers.shopId, SHOP_ID)));
    }

    revalidate();
    await recordAudit("purchase.create", {
      entity: input.reference?.trim() || "Purchase",
      detail: `${pkr(total)}${remaining > 0 ? ` · ${pkr(remaining)} owed` : " · paid"}`,
    });
    log.info("purchase_created", { shopId: SHOP_ID, total, remaining });
    return { ok: true, id: purchaseId };
  } catch (e) {
    log.error("purchase_failed", e);
    return { ok: false, error: e instanceof Error ? e.message : "Failed to save purchase" };
  }
}

"use server";

import { randomUUID } from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { desc } from "drizzle-orm";
import { suppliers, supplierPayments, purchases } from "@/db/schema";
import { requireShopId, assertManager } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { pkr } from "@/lib/utils";

export type ActionResult = { ok: boolean; error?: string };

export type LedgerEntry =
  | { kind: "purchase"; id: string; createdAt: string; amount: number; remaining: number; reference: string | null; voided: boolean }
  | { kind: "payment"; id: string; createdAt: string; amount: number; note: string | null };
export type SupplierLedgerResult =
  | { ok: true; entries: LedgerEntry[] }
  | { ok: false; error: string };

// A supplier's full ledger — purchases (bills) and payments, newest first,
// scoped to this shop.
export async function getSupplierLedger(supplierId: string): Promise<SupplierLedgerResult> {
  try {
    const SHOP_ID = await requireShopId();
    const [s] = await db
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(and(eq(suppliers.id, supplierId), eq(suppliers.shopId, SHOP_ID)));
    if (!s) return { ok: false, error: "Supplier not found" };

    const [bills, pays] = await Promise.all([
      db
        .select({
          id: purchases.id,
          createdAt: purchases.createdAt,
          total: purchases.total,
          remaining: purchases.remaining,
          reference: purchases.reference,
          voidedAt: purchases.voidedAt,
        })
        .from(purchases)
        .where(and(eq(purchases.supplierId, supplierId), eq(purchases.shopId, SHOP_ID)))
        .orderBy(desc(purchases.createdAt))
        .limit(100),
      db
        .select({
          id: supplierPayments.id,
          createdAt: supplierPayments.createdAt,
          amount: supplierPayments.amount,
          note: supplierPayments.note,
        })
        .from(supplierPayments)
        .where(and(eq(supplierPayments.supplierId, supplierId), eq(supplierPayments.shopId, SHOP_ID)))
        .orderBy(desc(supplierPayments.createdAt))
        .limit(100),
    ]);

    const entries: LedgerEntry[] = [
      ...bills.map((b): LedgerEntry => ({
        kind: "purchase",
        id: b.id,
        createdAt: (b.createdAt as Date).toISOString(),
        amount: Number(b.total),
        remaining: Number(b.remaining),
        reference: b.reference,
        voided: Boolean(b.voidedAt),
      })),
      ...pays.map((p): LedgerEntry => ({
        kind: "payment",
        id: p.id,
        createdAt: (p.createdAt as Date).toISOString(),
        amount: Number(p.amount),
        note: p.note,
      })),
    ].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return { ok: true, entries };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}
export type SupplierResult =
  | { ok: true; supplier: { id: string; name: string; mobile: string | null } }
  | { ok: false; error: string };

function revalidate() {
  revalidatePath("/suppliers");
  revalidatePath("/purchases");
  revalidatePath("/dashboard");
}

// Record a payment to a supplier, clearing part of the payable (udhaar).
export async function paySupplier(input: {
  supplierId: string;
  amount: number;
  note?: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
    if (amount <= 0) return { ok: false, error: "Enter an amount greater than 0" };

    const [s] = await db
      .select({ id: suppliers.id, name: suppliers.name, payable: suppliers.payableBalance })
      .from(suppliers)
      .where(and(eq(suppliers.id, input.supplierId), eq(suppliers.shopId, SHOP_ID)));
    if (!s) return { ok: false, error: "Supplier not found" };

    // Don't let the payable go negative — cap at what's owed.
    const applied = Math.min(amount, Number(s.payable));
    if (applied <= 0) return { ok: false, error: "Nothing is owed to this supplier" };

    await db
      .update(suppliers)
      .set({ payableBalance: sql`${suppliers.payableBalance} - ${applied}` })
      .where(and(eq(suppliers.id, input.supplierId), eq(suppliers.shopId, SHOP_ID)));

    await db.insert(supplierPayments).values({
      id: randomUUID(),
      shopId: SHOP_ID,
      supplierId: input.supplierId,
      amount: applied,
      note: input.note?.trim() || null,
    });

    await recordAudit("supplier.payment", { entity: s.name, detail: `${pkr(applied)} paid` });

    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createSupplier(input: {
  name: string;
  mobile?: string | null;
  note?: string | null;
}): Promise<SupplierResult> {
  try {
    const SHOP_ID = await requireShopId();
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Supplier name is required" };
    const id = randomUUID();
    const mobile = input.mobile?.trim() || null;
    await db.insert(suppliers).values({
      id,
      shopId: SHOP_ID,
      name,
      mobile,
      note: input.note?.trim() || null,
    });
    revalidate();
    return { ok: true, supplier: { id, name, mobile } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateSupplier(input: {
  id: string;
  name: string;
  mobile?: string | null;
  note?: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Supplier name is required" };
    await db
      .update(suppliers)
      .set({
        name,
        mobile: input.mobile?.trim() || null,
        note: input.note?.trim() || null,
      })
      .where(and(eq(suppliers.id, input.id), eq(suppliers.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteSupplier(id: string): Promise<ActionResult> {
  try {
    const SHOP_ID = (await assertManager()).shopId;
    await db
      .delete(suppliers)
      .where(and(eq(suppliers.id, id), eq(suppliers.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

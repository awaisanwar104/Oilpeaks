"use server";

import { randomUUID } from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { suppliers, supplierPayments } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };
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
      .select({ id: suppliers.id, payable: suppliers.payableBalance })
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
    const SHOP_ID = await requireShopId();
    await db
      .delete(suppliers)
      .where(and(eq(suppliers.id, id), eq(suppliers.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

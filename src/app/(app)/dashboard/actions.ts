"use server";

import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { baySessions, suppliers } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };

export type SupplierResult =
  | { ok: true; supplier: { id: string; name: string; mobile: string | null } }
  | { ok: false; error: string };

/** Put a car into a service bay (replacing whatever was there). */
export async function assignBay(input: {
  bayNo: number;
  customerId?: string | null;
  label: string;
  note?: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const label = input.label?.trim();
    if (!label) return { ok: false, error: "Enter a plate or customer name" };
    // One occupant per bay: clear the bay first.
    await db
      .delete(baySessions)
      .where(and(eq(baySessions.shopId, SHOP_ID), eq(baySessions.bayNo, input.bayNo)));
    await db.insert(baySessions).values({
      id: randomUUID(),
      shopId: SHOP_ID,
      bayNo: input.bayNo,
      customerId: input.customerId || null,
      label,
      note: input.note?.trim() || null,
    });
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Free a service bay. */
export async function freeBay(bayNo: number): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    await db
      .delete(baySessions)
      .where(and(eq(baySessions.shopId, SHOP_ID), eq(baySessions.bayNo, bayNo)));
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Add a supplier (used by the Create-PO flow). */
export async function addSupplier(input: {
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
    revalidatePath("/dashboard");
    return { ok: true, supplier: { id, name, mobile } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

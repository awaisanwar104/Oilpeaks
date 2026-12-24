"use server";

import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { baySessions } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };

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

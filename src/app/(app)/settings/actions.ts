"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { shops } from "@/db/schema";
import { requireShopId, assertManager } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };

export async function updateShop(input: {
  name: string;
  phone: string | null;
  address?: string | null;
  ntn?: string | null;
  logoUrl?: string | null;
  bayCount?: number;
  taxPercent?: number;
  receiptFooter?: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = (await assertManager()).shopId;
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Shop name is required" };
    // Guard against an oversized logo bloating the row (data URLs).
    if (input.logoUrl && input.logoUrl.length > 700_000) {
      return { ok: false, error: "Logo is too large — use an image under ~500 KB." };
    }
    const bayCount =
      input.bayCount !== undefined
        ? Math.min(12, Math.max(1, Math.round(input.bayCount)))
        : undefined;
    // Clamp tax to a sane 0–100%.
    const taxPercent =
      input.taxPercent !== undefined
        ? Math.min(100, Math.max(0, input.taxPercent))
        : undefined;
    const receiptFooter =
      input.receiptFooter !== undefined
        ? input.receiptFooter?.trim().slice(0, 300) || null
        : undefined;
    await db
      .update(shops)
      .set({
        name,
        phone: input.phone?.trim() || null,
        address: input.address?.trim() || null,
        ntn: input.ntn?.trim() || null,
        ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl || null } : {}),
        ...(bayCount !== undefined ? { bayCount } : {}),
        ...(taxPercent !== undefined ? { taxPercent } : {}),
        ...(receiptFooter !== undefined ? { receiptFooter } : {}),
      })
      .where(eq(shops.id, SHOP_ID));
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { shops } from "@/db/schema";

const SHOP_ID = "shop_cargeek";

export type ActionResult = { ok: boolean; error?: string };

export async function updateShop(input: {
  name: string;
  phone: string | null;
}): Promise<ActionResult> {
  try {
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Shop name is required" };
    await db
      .update(shops)
      .set({ name, phone: input.phone?.trim() || null })
      .where(eq(shops.id, SHOP_ID));
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

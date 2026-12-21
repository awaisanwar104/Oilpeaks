"use server";

import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };

export async function addExpense(input: {
  category: string;
  amount: number;
  note: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const category = input.category?.trim();
    const amount = Number(input.amount) || 0;
    if (!category) return { ok: false, error: "Category is required" };
    if (amount <= 0) return { ok: false, error: "Enter an amount greater than 0" };

    await db.insert(expenses).values({
      id: randomUUID(),
      shopId: SHOP_ID,
      category,
      amount,
      note: input.note?.trim() || null,
    });
    revalidatePath("/expenses");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    await db
      .delete(expenses)
      .where(and(eq(expenses.id, id), eq(expenses.shopId, SHOP_ID)));
    revalidatePath("/expenses");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

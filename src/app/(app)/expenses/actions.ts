"use server";

import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { expenses } from "@/db/schema";

const SHOP_ID = "shop_cargeek";

export type ActionResult = { ok: boolean; error?: string };

export async function addExpense(input: {
  category: string;
  amount: number;
  note: string | null;
}): Promise<ActionResult> {
  try {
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
    await db.delete(expenses).where(eq(expenses.id, id));
    revalidatePath("/expenses");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

"use server";

import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };

// A "YYYY-MM-DD" date is anchored at local noon so it lands on the intended
// calendar day regardless of timezone.
function dateAt(date?: string | null): Date | undefined {
  if (!date) return undefined;
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function addExpense(input: {
  category: string;
  amount: number;
  note: string | null;
  date?: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const category = input.category?.trim();
    const amount = Number(input.amount) || 0;
    if (!category) return { ok: false, error: "Category is required" };
    if (amount <= 0) return { ok: false, error: "Enter an amount greater than 0" };

    const when = dateAt(input.date);
    await db.insert(expenses).values({
      id: randomUUID(),
      shopId: SHOP_ID,
      category,
      amount,
      note: input.note?.trim() || null,
      ...(when ? { createdAt: when } : {}),
    });
    revalidatePath("/expenses");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateExpense(
  id: string,
  input: { category: string; amount: number; note: string | null; date?: string | null },
): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const category = input.category?.trim();
    const amount = Number(input.amount) || 0;
    if (!category) return { ok: false, error: "Category is required" };
    if (amount <= 0) return { ok: false, error: "Enter an amount greater than 0" };

    const when = dateAt(input.date);
    const res = await db
      .update(expenses)
      .set({
        category,
        amount,
        note: input.note?.trim() || null,
        ...(when ? { createdAt: when } : {}),
      })
      .where(and(eq(expenses.id, id), eq(expenses.shopId, SHOP_ID)));
    // neon-http returns rowCount; guard against editing another shop's row.
    if ((res as { rowCount?: number }).rowCount === 0) {
      return { ok: false, error: "Expense not found" };
    }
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

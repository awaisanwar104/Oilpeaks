"use server";

import { randomUUID } from "crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { customers, vehicles, invoices } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };

export type CustomerInvoice = {
  id: string;
  number: string;
  createdAt: string; // ISO
  total: number;
  paymentType: string;
  remaining: number;
};
export type CustomerHistoryResult =
  | { ok: true; invoices: CustomerInvoice[] }
  | { ok: false; error: string };

// A customer's past invoices (newest first), scoped to this shop.
export async function getCustomerInvoices(customerId: string): Promise<CustomerHistoryResult> {
  try {
    const SHOP_ID = await requireShopId();
    const rows = await db
      .select({
        id: invoices.id,
        number: invoices.number,
        createdAt: invoices.createdAt,
        total: invoices.total,
        paymentType: invoices.paymentType,
        remaining: invoices.remaining,
      })
      .from(invoices)
      .where(and(eq(invoices.customerId, customerId), eq(invoices.shopId, SHOP_ID)))
      .orderBy(desc(invoices.createdAt))
      .limit(100);
    return {
      ok: true,
      invoices: rows.map((r) => ({
        id: r.id,
        number: r.number,
        createdAt: (r.createdAt as Date).toISOString(),
        total: Number(r.total),
        paymentType: r.paymentType,
        remaining: Number(r.remaining),
      })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

function revalidate() {
  revalidatePath("/vehicles");
  revalidatePath("/dashboard");
  revalidatePath("/pos");
  revalidatePath("/analytics");
  revalidatePath("/incomes");
}

export async function addCustomerVehicle(input: {
  name: string;
  mobile: string | null;
  openingKhata: number;
  plate: string | null;
  make: string | null;
  model: string | null;
  oilGrade: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Customer name is required" };

    const customerId = randomUUID();
    await db.insert(customers).values({
      id: customerId,
      shopId: SHOP_ID,
      name,
      mobile: input.mobile?.trim() || null,
      khataBalance: Math.max(0, Number(input.openingKhata) || 0),
    });

    if (input.plate?.trim()) {
      await db.insert(vehicles).values({
        id: randomUUID(),
        customerId,
        plate: input.plate.trim(),
        make: input.make?.trim() || null,
        model: input.model?.trim() || null,
        oilGrade: input.oilGrade?.trim() || null,
      });
    }
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function recordKhataPayment(
  customerId: string,
  amount: number,
): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const amt = Number(amount) || 0;
    if (amt <= 0) return { ok: false, error: "Enter an amount greater than 0" };
    await db
      .update(customers)
      .set({ khataBalance: sql`GREATEST(0, ${customers.khataBalance} - ${amt})` })
      .where(and(eq(customers.id, customerId), eq(customers.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

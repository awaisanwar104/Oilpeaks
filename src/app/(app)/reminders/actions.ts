"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { customers, vehicles } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type ActionResult = { ok: boolean; error?: string };

function revalidate() {
  revalidatePath("/reminders");
  revalidatePath("/dashboard");
  revalidatePath("/vehicles");
}

// Confirm a vehicle belongs to a customer of this shop (vehicles have no
// shop_id of their own — ownership flows through the customer).
async function ownsVehicle(vehicleId: string, shopId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .innerJoin(customers, eq(vehicles.customerId, customers.id))
    .where(and(eq(vehicles.id, vehicleId), eq(customers.shopId, shopId)));
  return Boolean(row);
}

// Record that a vehicle was serviced today and schedule the next service
// `intervalMonths` ahead (default 3 — the common oil-change cycle).
export async function markServiced(
  vehicleId: string,
  intervalMonths = 3,
): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    if (!(await ownsVehicle(vehicleId, SHOP_ID)))
      return { ok: false, error: "Vehicle not found" };

    const months = Math.min(24, Math.max(1, Math.floor(intervalMonths) || 3));
    const now = new Date();
    const next = new Date(now);
    next.setMonth(next.getMonth() + months);

    await db
      .update(vehicles)
      .set({ lastServiceAt: now, nextServiceAt: next })
      .where(eq(vehicles.id, vehicleId));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

// Set (or clear, with null) a vehicle's next-service date manually.
export async function setNextService(
  vehicleId: string,
  dateISO: string | null,
): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    if (!(await ownsVehicle(vehicleId, SHOP_ID)))
      return { ok: false, error: "Vehicle not found" };

    let next: Date | null = null;
    if (dateISO) {
      const d = new Date(dateISO);
      if (Number.isNaN(d.getTime())) return { ok: false, error: "Invalid date" };
      next = d;
    }

    await db
      .update(vehicles)
      .set({ nextServiceAt: next })
      .where(eq(vehicles.id, vehicleId));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

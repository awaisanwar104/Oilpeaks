"use server";

import { randomUUID } from "crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { customers, vehicles, invoices, khataPayments } from "@/db/schema";
import { requireShopId, assertManager } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { pkr } from "@/lib/utils";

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

export type VehicleRow = {
  id: string;
  plate: string;
  make: string | null;
  model: string | null;
  oilGrade: string | null;
  mileage: number | null;
};
export type VehiclesResult = { ok: true; vehicles: VehicleRow[] } | { ok: false; error: string };

async function ownsCustomer(customerId: string, shopId: string): Promise<boolean> {
  const [c] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(and(eq(customers.id, customerId), eq(customers.shopId, shopId)));
  return Boolean(c);
}

async function ownsVehicleViaCustomer(vehicleId: string, shopId: string): Promise<boolean> {
  const [v] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .innerJoin(customers, eq(vehicles.customerId, customers.id))
    .where(and(eq(vehicles.id, vehicleId), eq(customers.shopId, shopId)));
  return Boolean(v);
}

export async function updateCustomer(input: {
  id: string;
  name: string;
  mobile: string | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Name is required" };
    await db
      .update(customers)
      .set({ name, mobile: input.mobile?.trim() || null })
      .where(and(eq(customers.id, input.id), eq(customers.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

// Delete a customer — only when it's safe (no invoices, no khata owed). Removes
// their vehicles too.
export async function deleteCustomer(id: string): Promise<ActionResult> {
  try {
    const SHOP_ID = (await assertManager()).shopId;
    if (!(await ownsCustomer(id, SHOP_ID))) return { ok: false, error: "Customer not found" };

    const [inv] = await db
      .select({ c: sql<number>`count(*)` })
      .from(invoices)
      .where(and(eq(invoices.customerId, id), eq(invoices.shopId, SHOP_ID)));
    if (Number(inv?.c ?? 0) > 0)
      return { ok: false, error: "This customer has sales history, so they can't be deleted." };

    const [cust] = await db.select({ bal: customers.khataBalance }).from(customers).where(eq(customers.id, id));
    if (Number(cust?.bal ?? 0) > 0)
      return { ok: false, error: "Clear their khata balance before deleting." };

    await db.delete(vehicles).where(eq(vehicles.customerId, id));
    await db.delete(customers).where(and(eq(customers.id, id), eq(customers.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function getCustomerVehicles(customerId: string): Promise<VehiclesResult> {
  try {
    const SHOP_ID = await requireShopId();
    if (!(await ownsCustomer(customerId, SHOP_ID))) return { ok: false, error: "Customer not found" };
    const rows = await db
      .select({
        id: vehicles.id,
        plate: vehicles.plate,
        make: vehicles.make,
        model: vehicles.model,
        oilGrade: vehicles.oilGrade,
        mileage: vehicles.mileage,
      })
      .from(vehicles)
      .where(eq(vehicles.customerId, customerId));
    return { ok: true, vehicles: rows.map((v) => ({ ...v, mileage: v.mileage ?? null })) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function addVehicle(input: {
  customerId: string;
  plate: string;
  make: string | null;
  model: string | null;
  oilGrade: string | null;
  mileage: number | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    if (!(await ownsCustomer(input.customerId, SHOP_ID))) return { ok: false, error: "Customer not found" };
    const plate = input.plate?.trim();
    if (!plate) return { ok: false, error: "Plate is required" };
    await db.insert(vehicles).values({
      id: randomUUID(),
      customerId: input.customerId,
      plate,
      make: input.make?.trim() || null,
      model: input.model?.trim() || null,
      oilGrade: input.oilGrade?.trim() || null,
      mileage: input.mileage != null && input.mileage > 0 ? Math.floor(input.mileage) : null,
    });
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateVehicle(input: {
  id: string;
  plate: string;
  make: string | null;
  model: string | null;
  oilGrade: string | null;
  mileage: number | null;
}): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    if (!(await ownsVehicleViaCustomer(input.id, SHOP_ID))) return { ok: false, error: "Vehicle not found" };
    const plate = input.plate?.trim();
    if (!plate) return { ok: false, error: "Plate is required" };
    await db
      .update(vehicles)
      .set({
        plate,
        make: input.make?.trim() || null,
        model: input.model?.trim() || null,
        oilGrade: input.oilGrade?.trim() || null,
        mileage: input.mileage != null && input.mileage > 0 ? Math.floor(input.mileage) : null,
      })
      .where(eq(vehicles.id, input.id));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteVehicle(vehicleId: string): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    if (!(await ownsVehicleViaCustomer(vehicleId, SHOP_ID))) return { ok: false, error: "Vehicle not found" };
    const [inv] = await db
      .select({ c: sql<number>`count(*)` })
      .from(invoices)
      .where(eq(invoices.vehicleId, vehicleId));
    if (Number(inv?.c ?? 0) > 0)
      return { ok: false, error: "This vehicle has sales history, so it can't be deleted." };
    await db.delete(vehicles).where(eq(vehicles.id, vehicleId));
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
    // Verify the customer is this shop's before logging/decrementing.
    if (!(await ownsCustomer(customerId, SHOP_ID))) return { ok: false, error: "Customer not found" };

    await db
      .update(customers)
      .set({ khataBalance: sql`GREATEST(0, ${customers.khataBalance} - ${amt})` })
      .where(and(eq(customers.id, customerId), eq(customers.shopId, SHOP_ID)));

    // Record the repayment in the ledger (so it shows in the customer's history).
    await db.insert(khataPayments).values({
      id: randomUUID(),
      shopId: SHOP_ID,
      customerId,
      amount: amt,
    });

    await recordAudit("khata.payment", { detail: `${pkr(amt)} received on khata` });

    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export type KhataPaymentRow = { id: string; amount: number; createdAt: string };
export type KhataPaymentsResult =
  | { ok: true; payments: KhataPaymentRow[] }
  | { ok: false; error: string };

// A customer's khata repayments (newest first), scoped to this shop.
export async function getCustomerPayments(customerId: string): Promise<KhataPaymentsResult> {
  try {
    const SHOP_ID = await requireShopId();
    const rows = await db
      .select({ id: khataPayments.id, amount: khataPayments.amount, createdAt: khataPayments.createdAt })
      .from(khataPayments)
      .where(and(eq(khataPayments.customerId, customerId), eq(khataPayments.shopId, SHOP_ID)))
      .orderBy(desc(khataPayments.createdAt))
      .limit(100);
    return {
      ok: true,
      payments: rows.map((r) => ({
        id: r.id,
        amount: Number(r.amount),
        createdAt: (r.createdAt as Date).toISOString(),
      })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

"use server";

import { randomUUID } from "crypto";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { shops, users, shopPayments, announcements } from "@/db/schema";
import { assertSuperAdmin, hashPassword } from "@/lib/auth";
import { seedShopDefaults } from "@/db/seed-shop";

export type AdminResult = { ok: true } | { ok: false; error: string };

function revalidate() {
  revalidatePath("/admin");
  revalidatePath("/admin/shops");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/notifications");
}

/** Onboard a brand-new shop with its first manager login. */
export async function onboardShop(input: {
  shopName: string;
  ownerName: string;
  email: string;
  password: string;
  plan?: string;
}): Promise<AdminResult> {
  try {
    await assertSuperAdmin();
    const shopName = input.shopName?.trim();
    const ownerName = input.ownerName?.trim() || shopName;
    const email = input.email?.trim().toLowerCase();
    if (!shopName) return { ok: false, error: "Shop name is required" };
    if (!email) return { ok: false, error: "Owner login email is required" };
    if (!input.password || input.password.length < 6)
      return { ok: false, error: "Password must be at least 6 characters" };

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) return { ok: false, error: "That email is already in use" };

    const shopId = "shop_" + randomUUID().slice(0, 12);
    await db.insert(shops).values({
      id: shopId,
      name: shopName,
      brand: "Oilpeaks",
      plan: input.plan?.trim() || "free",
      subStatus: "trial",
      status: "active",
    });
    await db.insert(users).values({
      id: randomUUID(),
      shopId,
      name: ownerName,
      email,
      passwordHash: hashPassword(input.password),
      role: "manager",
      emailVerified: true, // onboarded by the platform owner — ready to sign in
    });
    try {
      await seedShopDefaults(shopId);
    } catch {
      /* shop can add categories later */
    }
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Suspend or reactivate a shop (suspended shops are locked out of the app). */
export async function setShopStatus(shopId: string, status: "active" | "suspended"): Promise<AdminResult> {
  try {
    await assertSuperAdmin();
    await db.update(shops).set({ status }).where(eq(shops.id, shopId));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Record a subscription payment from a shop. If a new valid-through date is
 *  given, it also marks the subscription active and extends it (the common
 *  case: "they paid, mark them paid till <date>"). */
export async function recordShopPayment(input: {
  shopId: string;
  amount: number;
  method: string;
  note?: string | null;
  paidAt?: string | null; // YYYY-MM-DD, defaults to today
  extendUntil?: string | null; // YYYY-MM-DD; also activates the subscription
  plan?: string | null; // optional plan change on payment
}): Promise<AdminResult> {
  try {
    const admin = await assertSuperAdmin();
    const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
    if (amount <= 0) return { ok: false, error: "Enter an amount greater than 0" };

    const paidAt = input.paidAt ? new Date(`${input.paidAt}T12:00:00`) : new Date();
    if (Number.isNaN(paidAt.getTime())) return { ok: false, error: "Invalid payment date" };
    const periodEnd = input.extendUntil ? new Date(`${input.extendUntil}T23:59:59.999`) : null;
    if (input.extendUntil && Number.isNaN(periodEnd?.getTime())) return { ok: false, error: "Invalid period date" };

    await db.insert(shopPayments).values({
      id: randomUUID(),
      shopId: input.shopId,
      amount,
      method: input.method?.trim() || "cash",
      note: input.note?.trim() || null,
      periodEnd,
      paidAt,
      recordedBy: admin.name,
    });

    // Paying advances the subscription: active, valid through the new date.
    if (periodEnd) {
      const set: { subStatus: "active"; subUntil: Date; plan?: string } = { subStatus: "active", subUntil: periodEnd };
      if (input.plan?.trim()) set.plan = input.plan.trim();
      await db.update(shops).set(set).where(eq(shops.id, input.shopId));
    } else if (input.plan?.trim()) {
      await db.update(shops).set({ plan: input.plan.trim() }).where(eq(shops.id, input.shopId));
    }

    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export type PaymentRow = {
  id: string;
  amount: number;
  method: string;
  note: string | null;
  periodEnd: string | null;
  paidAt: string;
  recordedBy: string | null;
};

/** Load a shop's payment history (for the admin payments modal). */
export async function fetchShopPayments(
  shopId: string,
): Promise<{ ok: true; payments: PaymentRow[]; total: number } | { ok: false; error: string }> {
  try {
    await assertSuperAdmin();
    const rows = await db
      .select()
      .from(shopPayments)
      .where(eq(shopPayments.shopId, shopId))
      .orderBy(desc(shopPayments.paidAt));
    return {
      ok: true,
      total: rows.reduce((s, r) => s + r.amount, 0),
      payments: rows.map((r) => ({
        id: r.id,
        amount: r.amount,
        method: r.method,
        note: r.note,
        periodEnd: r.periodEnd ? r.periodEnd.toISOString() : null,
        paidAt: r.paidAt.toISOString(),
        recordedBy: r.recordedBy,
      })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Remove a wrongly-entered payment (ledger correction). */
export async function deleteShopPayment(paymentId: string): Promise<AdminResult> {
  try {
    await assertSuperAdmin();
    await db.delete(shopPayments).where(eq(shopPayments.id, paymentId));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Set a shop's plan + subscription status + valid-through date. */
export async function setShopSubscription(input: {
  shopId: string;
  plan: string;
  subStatus: "trial" | "active" | "expired";
  subUntil?: string | null; // YYYY-MM-DD or null
}): Promise<AdminResult> {
  try {
    await assertSuperAdmin();
    const until = input.subUntil ? new Date(`${input.subUntil}T23:59:59.999`) : null;
    if (input.subUntil && Number.isNaN(until?.getTime())) return { ok: false, error: "Invalid date" };
    await db
      .update(shops)
      .set({ plan: input.plan.trim() || "free", subStatus: input.subStatus, subUntil: until })
      .where(eq(shops.id, input.shopId));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/* ---------------- broadcast announcements ---------------- */

/** Post a new announcement shown to every shop (active immediately). */
export async function createAnnouncement(input: {
  title: string;
  body: string;
  level?: "info" | "warning" | "critical";
}): Promise<AdminResult> {
  try {
    const admin = await assertSuperAdmin();
    const title = input.title?.trim();
    const body = input.body?.trim();
    if (!title) return { ok: false, error: "Title is required" };
    if (!body) return { ok: false, error: "Message is required" };
    await db.insert(announcements).values({
      id: randomUUID(),
      title,
      body,
      level: input.level ?? "info",
      active: true,
      createdBy: admin.name,
    });
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Show or hide an announcement to shops. */
export async function setAnnouncementActive(id: string, active: boolean): Promise<AdminResult> {
  try {
    await assertSuperAdmin();
    await db.update(announcements).set({ active }).where(eq(announcements.id, id));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/** Delete an announcement permanently. */
export async function deleteAnnouncement(id: string): Promise<AdminResult> {
  try {
    await assertSuperAdmin();
    await db.delete(announcements).where(eq(announcements.id, id));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

"use server";

import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { shops, users } from "@/db/schema";
import { assertSuperAdmin, hashPassword } from "@/lib/auth";
import { seedShopDefaults } from "@/db/seed-shop";

export type AdminResult = { ok: true } | { ok: false; error: string };

function revalidate() {
  revalidatePath("/admin");
  revalidatePath("/admin/shops");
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

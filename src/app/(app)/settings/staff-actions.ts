"use server";

import { randomUUID } from "crypto";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import { assertManager, hashPassword } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { normalizeRole, ROLE_LABELS, type Role } from "@/lib/roles";

export type StaffRow = {
  id: string;
  name: string;
  email: string | null;
  role: Role;
  isYou: boolean;
};
export type StaffResult = { ok: true } | { ok: false; error: string };
export type StaffListResult = { ok: true; staff: StaffRow[] } | { ok: false; error: string };

function revalidate() {
  revalidatePath("/settings");
}

async function managerCount(shopId: string): Promise<number> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.shopId, shopId), eq(users.role, "manager")));
  return rows.length;
}

export async function getStaff(): Promise<StaffListResult> {
  try {
    const me = await assertManager();
    const rows = await db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role })
      .from(users)
      .where(eq(users.shopId, me.shopId));
    return {
      ok: true,
      staff: rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        role: normalizeRole(r.role),
        isYou: r.id === me.userId,
      })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createStaff(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
}): Promise<StaffResult> {
  try {
    const me = await assertManager();
    const name = input.name?.trim();
    const email = input.email?.trim().toLowerCase();
    const role = normalizeRole(input.role);
    if (!name) return { ok: false, error: "Name is required" };
    if (!email) return { ok: false, error: "Login email is required" };
    if (!input.password || input.password.length < 6)
      return { ok: false, error: "Password must be at least 6 characters" };

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) return { ok: false, error: "That email is already in use" };

    await db.insert(users).values({
      id: randomUUID(),
      shopId: me.shopId,
      name,
      email,
      passwordHash: hashPassword(input.password),
      role,
      emailVerified: true, // staff created by the owner sign in straight away
    });
    await recordAudit("staff.create", { entity: name, detail: `added as ${ROLE_LABELS[role]}` });
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateStaffRole(input: { userId: string; role: Role }): Promise<StaffResult> {
  try {
    const me = await assertManager();
    const role = normalizeRole(input.role);

    const [target] = await db
      .select({ id: users.id, name: users.name, role: users.role })
      .from(users)
      .where(and(eq(users.id, input.userId), eq(users.shopId, me.shopId)));
    if (!target) return { ok: false, error: "Staff member not found" };

    // Don't let the shop lose its last manager.
    if (normalizeRole(target.role) === "manager" && role !== "manager" && (await managerCount(me.shopId)) <= 1)
      return { ok: false, error: "The shop needs at least one manager." };

    await db
      .update(users)
      .set({ role })
      .where(and(eq(users.id, input.userId), eq(users.shopId, me.shopId)));
    await recordAudit("staff.role", { entity: target.name, detail: `role set to ${ROLE_LABELS[role]}` });
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function resetStaffPassword(input: { userId: string; password: string }): Promise<StaffResult> {
  try {
    const me = await assertManager();
    if (!input.password || input.password.length < 6)
      return { ok: false, error: "Password must be at least 6 characters" };
    await db
      .update(users)
      .set({ passwordHash: hashPassword(input.password) })
      .where(and(eq(users.id, input.userId), eq(users.shopId, me.shopId)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteStaff(userId: string): Promise<StaffResult> {
  try {
    const me = await assertManager();
    if (userId === me.userId) return { ok: false, error: "You can't remove your own account." };

    const [target] = await db
      .select({ id: users.id, name: users.name, role: users.role })
      .from(users)
      .where(and(eq(users.id, userId), eq(users.shopId, me.shopId)));
    if (!target) return { ok: false, error: "Staff member not found" };
    if (normalizeRole(target.role) === "manager" && (await managerCount(me.shopId)) <= 1)
      return { ok: false, error: "The shop needs at least one manager." };

    await db.delete(users).where(and(eq(users.id, userId), eq(users.shopId, me.shopId), ne(users.id, me.userId)));
    await recordAudit("staff.delete", { entity: target.name, detail: "staff account removed" });
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

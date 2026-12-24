"use server";

import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { shops, users } from "@/db/schema";
import { seedShopDefaults } from "@/db/seed-shop";
import { ensureSchema } from "@/db/ensure-schema";
import { hashPassword, verifyPassword, startSession, endSession } from "@/lib/auth";

export type AuthResult = { ok: false; error: string } | void;

function dbErrorMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/duplicate key|unique/i.test(msg))
    return "An account with this email already exists. Try logging in.";
  if (/relation .* does not exist|column .* does not exist/i.test(msg))
    return "The database isn't set up yet. Run the latest setup SQL in Neon, then try again.";
  return "Something went wrong. Please try again.";
}

export async function signup(input: {
  shop: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const shopName = input.shop?.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!shopName) return { ok: false, error: "Shop name is required" };
  if (!email || !email.includes("@"))
    return { ok: false, error: "Enter a valid email" };
  if (!password || password.length < 8)
    return { ok: false, error: "Password must be at least 8 characters" };

  try {
    await ensureSchema();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email));
    if (existing)
      return { ok: false, error: "An account with this email already exists. Try logging in." };

    const shopId = "shop_" + randomUUID().slice(0, 12);
    const userId = randomUUID();

    await db.insert(shops).values({ id: shopId, name: shopName, brand: "Oilpeaks" });
    await db.insert(users).values({
      id: userId,
      shopId,
      name: shopName,
      email,
      passwordHash: hashPassword(password),
      role: "manager",
    });
    // Starter categories are a convenience — never let them block signup.
    try {
      await seedShopDefaults(shopId);
    } catch {
      // ignore: shop can add categories later
    }

    await startSession({ userId, shopId, name: shopName });
  } catch (e) {
    return { ok: false, error: dbErrorMessage(e) };
  }
  redirect("/dashboard");
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  if (!email || !password)
    return { ok: false, error: "Enter your email and password" };

  try {
    await ensureSchema();
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash))
      return { ok: false, error: "Incorrect email or password" };

    await startSession({ userId: user.id, shopId: user.shopId, name: user.name });
  } catch (e) {
    return { ok: false, error: dbErrorMessage(e) };
  }
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/");
}

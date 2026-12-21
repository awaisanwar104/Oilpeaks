"use server";

import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { shops, users } from "@/db/schema";
import { seedShopDefaults } from "@/db/seed-shop";
import { hashPassword, verifyPassword, startSession, endSession } from "@/lib/auth";

export type AuthResult = { ok: false; error: string } | void;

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

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email));
  if (existing)
    return { ok: false, error: "An account with this email already exists" };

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
  await seedShopDefaults(shopId);

  await startSession({ userId, shopId, name: shopName });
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

  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash))
    return { ok: false, error: "Incorrect email or password" };

  await startSession({ userId: user.id, shopId: user.shopId, name: user.name });
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/");
}

"use server";

import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/db";
import { shops, users } from "@/db/schema";
import { seedShopDefaults } from "@/db/seed-shop";
import { ensureSchema } from "@/db/ensure-schema";
import { hashPassword, verifyPassword, startSession, endSession } from "@/lib/auth";
import { normalizeRole, type Role } from "@/lib/roles";
import { rateLimit, clearRateLimit } from "@/lib/rate-limit";
import { log } from "@/lib/logger";
import { isEmailConfigured, sendEmail, otpEmail } from "@/lib/email";
import { createOtp, verifyOtp, type OtpPurpose } from "@/lib/otp";

export type AuthResult =
  | { ok: false; error: string }
  | { ok: true; needsVerification: true; email: string }
  | void; // void = success and the action already redirected

export type SimpleResult = { ok: true } | { ok: false; error: string };

const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

async function clientIp(): Promise<string> {
  const h = await headers();
  const xff = h.get("x-forwarded-for");
  return (xff?.split(",")[0].trim() || h.get("x-real-ip") || "unknown").slice(0, 64);
}

function dbErrorMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/duplicate key|unique/i.test(msg))
    return "An account with this email already exists. Try logging in.";
  if (/relation .* does not exist|column .* does not exist/i.test(msg))
    return "The database isn't set up yet. Run the latest setup SQL in Neon, then try again.";
  return "Something went wrong. Please try again.";
}

/** Create and email a fresh OTP for an email+purpose. Best-effort. */
async function issueOtp(email: string, purpose: OtpPurpose): Promise<void> {
  const code = await createOtp(email, purpose);
  const { subject, html, text } = otpEmail(code, purpose);
  await sendEmail({ to: email, subject, html, text });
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
  if (!email || !email.includes("@")) return { ok: false, error: "Enter a valid email" };
  if (!password || password.length < 8)
    return { ok: false, error: "Password must be at least 8 characters" };

  const ip = await clientIp();
  const gate = await rateLimit(`signup-ip:${ip}`, 5, 60 * 60);
  if (!gate.ok) {
    log.warn("signup_rate_limited", { ip });
    return { ok: false, error: TOO_MANY };
  }

  const verifyByEmail = isEmailConfigured();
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
      // Verified immediately only when we can't actually email a code.
      emailVerified: !verifyByEmail,
    });
    try {
      await seedShopDefaults(shopId);
    } catch {
      // ignore: shop can add categories later
    }

    if (verifyByEmail) {
      await issueOtp(email, "signup");
      log.info("signup_pending_verification", { shopId });
      return { ok: true, needsVerification: true, email };
    }

    await startSession({ userId, shopId, name: shopName, role: "manager" });
    log.info("signup_ok", { shopId });
  } catch (e) {
    log.error("signup_failed", e, { email });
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
  if (!email || !password) return { ok: false, error: "Enter your email and password" };

  const ip = await clientIp();
  const byAccount = await rateLimit(`login:${email}`, 6, 15 * 60);
  if (!byAccount.ok) {
    log.warn("login_rate_limited", { email, scope: "account" });
    return { ok: false, error: TOO_MANY };
  }
  const byIp = await rateLimit(`login-ip:${ip}`, 30, 15 * 60);
  if (!byIp.ok) {
    log.warn("login_rate_limited", { ip, scope: "ip" });
    return { ok: false, error: TOO_MANY };
  }

  let verified: { userId: string; shopId: string; name: string; role: Role } | null = null;
  try {
    await ensureSchema();
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash))
      return { ok: false, error: "Incorrect email or password" };

    // Unverified account (email is configured) must verify before signing in.
    if (!user.emailVerified && isEmailConfigured()) {
      await issueOtp(email, "signup");
      return { ok: true, needsVerification: true, email };
    }

    await clearRateLimit(`login:${email}`);
    verified = { userId: user.id, shopId: user.shopId, name: user.name, role: normalizeRole(user.role) };
  } catch (e) {
    log.error("login_failed", e, { email });
    return { ok: false, error: dbErrorMessage(e) };
  }
  await startSession(verified);
  log.info("login_ok", { shopId: verified.shopId });
  redirect("/dashboard");
}

/** Verify the signup code and sign the user in. */
export async function verifyEmail(input: {
  email: string;
  code: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const ip = await clientIp();
  const gate = await rateLimit(`verify-ip:${ip}`, 20, 15 * 60);
  if (!gate.ok) return { ok: false, error: TOO_MANY };

  let session: { userId: string; shopId: string; name: string; role: Role } | null = null;
  try {
    await ensureSchema();
    const check = await verifyOtp(email, "signup", input.code);
    if (!check.ok) return { ok: false, error: check.error };

    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user) return { ok: false, error: "Account not found." };

    await db.update(users).set({ emailVerified: true }).where(eq(users.id, user.id));
    session = { userId: user.id, shopId: user.shopId, name: user.name, role: normalizeRole(user.role) };
    log.info("email_verified", { shopId: user.shopId });
  } catch (e) {
    log.error("verify_failed", e, { email });
    return { ok: false, error: dbErrorMessage(e) };
  }
  await startSession(session);
  redirect("/dashboard");
}

/** Resend a signup or reset code. Always returns ok (no account enumeration). */
export async function resendCode(input: {
  email: string;
  purpose: OtpPurpose;
}): Promise<SimpleResult> {
  const email = input.email.trim().toLowerCase();
  if (!email.includes("@")) return { ok: false, error: "Enter a valid email" };
  if (!isEmailConfigured())
    return { ok: false, error: "Email isn't set up yet, so codes can't be sent." };

  const ip = await clientIp();
  const gate = await rateLimit(`resend:${email}`, 4, 15 * 60);
  if (!gate.ok) return { ok: false, error: TOO_MANY };

  try {
    await ensureSchema();
    // Only actually send if the account exists (for signup) — but never reveal it.
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (user) await issueOtp(email, input.purpose);
  } catch (e) {
    log.error("resend_failed", e, { email });
  }
  return { ok: true };
}

/** Start password reset: email a code if the account exists. */
export async function requestPasswordReset(input: {
  email: string;
}): Promise<SimpleResult> {
  const email = input.email.trim().toLowerCase();
  if (!email.includes("@")) return { ok: false, error: "Enter a valid email" };
  if (!isEmailConfigured())
    return {
      ok: false,
      error: "Password reset isn't available — email sending isn't set up yet.",
    };

  const ip = await clientIp();
  const gate = await rateLimit(`reset-req:${email}`, 4, 15 * 60);
  const ipGate = await rateLimit(`reset-ip:${ip}`, 15, 60 * 60);
  if (!gate.ok || !ipGate.ok) return { ok: false, error: TOO_MANY };

  try {
    await ensureSchema();
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (user) await issueOtp(email, "reset");
  } catch (e) {
    log.error("reset_request_failed", e, { email });
  }
  // Generic: don't reveal whether the email is registered.
  return { ok: true };
}

/** Finish password reset: verify the code, set the new password, sign in. */
export async function resetPassword(input: {
  email: string;
  code: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  if (!input.password || input.password.length < 8)
    return { ok: false, error: "Password must be at least 8 characters" };

  const ip = await clientIp();
  const gate = await rateLimit(`reset-do-ip:${ip}`, 20, 15 * 60);
  if (!gate.ok) return { ok: false, error: TOO_MANY };

  let session: { userId: string; shopId: string; name: string; role: Role } | null = null;
  try {
    await ensureSchema();
    const check = await verifyOtp(email, "reset", input.code);
    if (!check.ok) return { ok: false, error: check.error };

    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user) return { ok: false, error: "Account not found." };

    await db
      .update(users)
      .set({ passwordHash: hashPassword(input.password), emailVerified: true })
      .where(eq(users.id, user.id));
    await clearRateLimit(`login:${email}`);
    session = { userId: user.id, shopId: user.shopId, name: user.name, role: normalizeRole(user.role) };
    log.info("password_reset", { shopId: user.shopId });
  } catch (e) {
    log.error("reset_failed", e, { email });
    return { ok: false, error: dbErrorMessage(e) };
  }
  await startSession(session);
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/");
}

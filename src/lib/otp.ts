import "server-only";
import { randomUUID, createHash, randomInt, timingSafeEqual } from "crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { emailOtps } from "@/db/schema";

export type OtpPurpose = "signup" | "reset";

const TTL_MIN = 10;
const MAX_ATTEMPTS = 5;

function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

/** Create a fresh 6-digit code for (email, purpose), invalidating older ones. */
export async function createOtp(email: string, purpose: OtpPurpose): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // Clear any previous codes for this email+purpose so only the newest works.
  await db
    .delete(emailOtps)
    .where(and(eq(emailOtps.email, email), eq(emailOtps.purpose, purpose)));
  await db.insert(emailOtps).values({
    id: randomUUID(),
    email,
    purpose,
    codeHash: hashCode(code),
    expiresAt: new Date(Date.now() + TTL_MIN * 60_000),
  });
  return code;
}

export type OtpResult = { ok: true } | { ok: false; error: string };

/** Verify a code for (email, purpose). Single-use, expiring, attempt-capped. */
export async function verifyOtp(
  email: string,
  purpose: OtpPurpose,
  code: string,
): Promise<OtpResult> {
  const clean = (code || "").replace(/\D/g, "");
  if (clean.length !== 6) return { ok: false, error: "Enter the 6-digit code" };

  const [row] = await db
    .select()
    .from(emailOtps)
    .where(and(eq(emailOtps.email, email), eq(emailOtps.purpose, purpose)))
    .orderBy(desc(emailOtps.createdAt))
    .limit(1);

  if (!row || row.usedAt) return { ok: false, error: "No active code. Request a new one." };
  if (row.expiresAt.getTime() < Date.now())
    return { ok: false, error: "This code has expired. Request a new one." };
  if (row.attempts >= MAX_ATTEMPTS)
    return { ok: false, error: "Too many wrong attempts. Request a new code." };

  const a = Buffer.from(hashCode(clean));
  const b = Buffer.from(row.codeHash);
  const match = a.length === b.length && timingSafeEqual(a, b);

  if (!match) {
    await db
      .update(emailOtps)
      .set({ attempts: sql`${emailOtps.attempts} + 1` })
      .where(eq(emailOtps.id, row.id));
    return { ok: false, error: "Incorrect code. Try again." };
  }

  await db.update(emailOtps).set({ usedAt: new Date() }).where(eq(emailOtps.id, row.id));
  return { ok: true };
}

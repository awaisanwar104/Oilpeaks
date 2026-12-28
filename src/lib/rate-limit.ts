import "server-only";
import { randomUUID } from "crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { authAttempts } from "@/db/schema";
import { log } from "@/lib/logger";

/*
  DB-backed rate limiting. The app runs on stateless serverless functions, so an
  in-memory counter wouldn't survive between invocations — attempts are recorded
  in the `auth_attempts` table and counted over a sliding window.
*/

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

/**
 * Count recent attempts for `bucket`; if under `max` within `windowSec`, record
 * this attempt and allow. Fails OPEN on any DB error (never locks users out
 * because logging failed) — the error is logged for monitoring.
 */
export async function rateLimit(
  bucket: string,
  max: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const since = new Date(Date.now() - windowSec * 1000);
  try {
    const rows = await db
      .select({ c: sql<number>`count(*)` })
      .from(authAttempts)
      .where(and(eq(authAttempts.bucket, bucket), gte(authAttempts.createdAt, since)));
    const count = Number(rows[0]?.c ?? 0);
    if (count >= max) {
      return { ok: false, retryAfterSec: windowSec };
    }
    await db.insert(authAttempts).values({ id: randomUUID(), bucket });
    // Opportunistic prune of this bucket's expired rows (keeps the table small).
    await db
      .delete(authAttempts)
      .where(and(eq(authAttempts.bucket, bucket), sql`${authAttempts.createdAt} < ${since}`));
    return { ok: true };
  } catch (e) {
    log.error("rate_limit_failed", e, { bucket });
    return { ok: true };
  }
}

/** Clear a bucket's attempts, e.g. after a successful login. */
export async function clearRateLimit(bucket: string): Promise<void> {
  try {
    await db.delete(authAttempts).where(eq(authAttempts.bucket, bucket));
  } catch (e) {
    log.error("rate_limit_clear_failed", e, { bucket });
  }
}

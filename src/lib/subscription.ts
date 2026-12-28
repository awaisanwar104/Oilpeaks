// Pure subscription helpers (safe to import anywhere). Expiry is computed from
// the valid-through date so there's no cron: a subscription whose date has
// passed reads as expired automatically.

export type SubStatus = "trial" | "active" | "expired";

/** A subscription is expired if explicitly marked so, or its date has passed. */
export function isExpired(subStatus: string, subUntil: Date | string | null): boolean {
  if (subStatus === "expired") return true;
  if (!subUntil) return false;
  const until = subUntil instanceof Date ? subUntil : new Date(subUntil);
  return !Number.isNaN(until.getTime()) && until.getTime() < Date.now();
}

/** The status to display, auto-flipping active/trial to expired past the date. */
export function effectiveSubStatus(subStatus: string, subUntil: Date | string | null): SubStatus {
  if (isExpired(subStatus, subUntil)) return "expired";
  return subStatus === "active" ? "active" : "trial";
}

// Days a shop keeps working after its subscription lapses, before auto-lockout.
export const GRACE_DAYS = 3;

/** True once the subscription has been expired longer than the grace window —
 *  at which point the shop is auto-suspended. An explicitly-expired shop with
 *  no date is past grace immediately (the admin forced it). */
export function isPastGrace(
  subStatus: string,
  subUntil: Date | string | null,
  graceDays: number = GRACE_DAYS,
): boolean {
  if (!subUntil) return subStatus === "expired";
  const until = subUntil instanceof Date ? subUntil : new Date(subUntil);
  if (Number.isNaN(until.getTime())) return subStatus === "expired";
  return until.getTime() + graceDays * 86_400_000 < Date.now();
}

/** Whole days left until the date (negative if past); null when no date. */
export function daysLeft(subUntil: Date | string | null): number | null {
  if (!subUntil) return null;
  const until = subUntil instanceof Date ? subUntil : new Date(subUntil);
  if (Number.isNaN(until.getTime())) return null;
  return Math.ceil((until.getTime() - Date.now()) / 86_400_000);
}

import "server-only";
import { randomUUID } from "crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { backups } from "@/db/schema";
import { requireShopId } from "@/lib/auth";
import { buildBackup } from "./backup-data";

// A fresh automatic snapshot is taken at most once per ~day. 20h (not 24) so a
// shop that opens the app every morning always gets a daily restore point.
const INTERVAL_MS = 20 * 60 * 60 * 1000;
const KEEP = 5; // retain the last 5 automatic snapshots per shop

/**
 * Take an automatic snapshot if the last one is stale. Called on a normal page
 * load (e.g. the dashboard). Best-effort and self-contained: the cheap "is it
 * due?" check runs every call, the heavy snapshot only ~once a day, and any
 * failure is swallowed so it can never block the page.
 */
export async function maybeAutoBackup(shopId: string): Promise<void> {
  try {
    const [latest] = await db
      .select({ createdAt: backups.createdAt })
      .from(backups)
      .where(and(eq(backups.shopId, shopId), eq(backups.kind, "auto")))
      .orderBy(desc(backups.createdAt))
      .limit(1);
    if (latest && Date.now() - new Date(latest.createdAt).getTime() < INTERVAL_MS) return;

    const snap = await buildBackup(shopId);
    await db.insert(backups).values({
      id: randomUUID(),
      shopId,
      kind: "auto",
      payload: JSON.stringify(snap),
      summary: JSON.stringify(snap.counts),
    });

    // Prune: keep only the most recent KEEP automatic snapshots.
    const stale = await db
      .select({ id: backups.id })
      .from(backups)
      .where(and(eq(backups.shopId, shopId), eq(backups.kind, "auto")))
      .orderBy(desc(backups.createdAt))
      .offset(KEEP);
    if (stale.length) {
      await db.delete(backups).where(inArray(backups.id, stale.map((s) => s.id)));
    }
  } catch {
    /* best-effort — never block the page on a backup */
  }
}

export type BackupListItem = {
  id: string;
  kind: string;
  createdAt: Date;
  counts: Record<string, number>;
};

/** Recent stored snapshots for this shop (no payload — just metadata). */
export async function listBackups(): Promise<BackupListItem[]> {
  const SHOP_ID = await requireShopId();
  const rows = await db
    .select({ id: backups.id, kind: backups.kind, summary: backups.summary, createdAt: backups.createdAt })
    .from(backups)
    .where(eq(backups.shopId, SHOP_ID))
    .orderBy(desc(backups.createdAt))
    .limit(20);
  return rows.map((r) => {
    let counts: Record<string, number> = {};
    try {
      counts = r.summary ? JSON.parse(r.summary) : {};
    } catch {
      counts = {};
    }
    return { id: r.id, kind: r.kind, createdAt: r.createdAt, counts };
  });
}

/** The full stored snapshot payload for one backup, scoped to this shop. */
export async function getBackupPayload(id: string): Promise<string | null> {
  const SHOP_ID = await requireShopId();
  const [row] = await db
    .select({ payload: backups.payload })
    .from(backups)
    .where(and(eq(backups.id, id), eq(backups.shopId, SHOP_ID)))
    .limit(1);
  return row?.payload ?? null;
}

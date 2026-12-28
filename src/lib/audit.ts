import "server-only";
import { randomUUID } from "crypto";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { getSession } from "@/lib/auth";

/**
 * Append one entry to the shop's activity log. Best-effort: logging must never
 * break the action it's recording. The acting user comes from the session
 * unless explicitly provided.
 */
export async function recordAudit(
  action: string,
  opts: { entity?: string | null; detail?: string | null; shopId?: string; userId?: string; userName?: string } = {},
): Promise<void> {
  try {
    const s = await getSession();
    const shopId = opts.shopId ?? s?.shopId;
    if (!shopId) return;
    await db.insert(auditLog).values({
      id: randomUUID(),
      shopId,
      userId: opts.userId ?? s?.userId ?? null,
      userName: opts.userName ?? s?.name ?? null,
      action,
      entity: opts.entity ?? null,
      detail: opts.detail ?? null,
    });
  } catch {
    /* never let an audit write break the real action */
  }
}

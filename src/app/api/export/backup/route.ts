import type { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureSchema } from "@/db/ensure-schema";
import { buildBackup } from "@/lib/backup-data";

// Full-data backup: one JSON snapshot of everything belonging to this shop, so
// the owner can download and keep a copy off-platform. Auth is NOT included
// (no password hashes leave the system). Scoped strictly to the session's shop.

export async function GET(_req: NextRequest) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const SHOP_ID = session.shopId;
  try {
    await ensureSchema();
  } catch {
    /* best-effort */
  }

  const backup = await buildBackup(SHOP_ID);

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(backup, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="oilpeaks-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

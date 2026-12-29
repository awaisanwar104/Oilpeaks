import type { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getBackupPayload } from "@/lib/auto-backup";

// Download a previously-stored snapshot (automatic or manual) as a JSON file.
// Scoped to the session's shop inside getBackupPayload.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;

  const payload = await getBackupPayload(id);
  if (!payload) return new Response("Not found", { status: 404 });

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(payload, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="oilpeaks-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

import type { NextRequest } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { getSession } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { ensureSchema } from "@/db/ensure-schema";
import {
  categories,
  brands,
  customers,
  vehicles,
  products,
  invoices,
  invoiceItems,
  expenses,
  suppliers,
  purchases,
  purchaseItems,
  supplierPayments,
  khataPayments,
} from "@/db/schema";

/*
  Restore from a backup JSON produced by /api/export/backup.

  Two modes (?mode=…):
  - merge (default): add-missing, skip-on-match. NEVER deletes or overwrites, so
    running it on a healthy shop is harmless (every row already exists → skipped).
  - replace: WIPE this shop's data first, then load the backup fresh. Destructive
    — manager-only and requires ?confirm=REPLACE. The shop's own profile row and
    user logins are left untouched.

  Everything is re-stamped to the session's own shop, so a backup can only ever
  load into the shop restoring it. Children load only when their parent belongs
  to this shop.
*/

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

// Convert any ISO-datetime string field back into a Date (all date columns are
// timestamptz; names/plates/notes never match this shape).
function revive<T extends Record<string, unknown>>(row: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = typeof v === "string" && ISO.test(v) ? new Date(v) : v;
  }
  return out as T;
}

type Counts = { added: number; skipped: number };
const zero = (): Counts => ({ added: 0, skipped: 0 });

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ ok: false, error: "Not signed in" }, { status: 401 });
  if (normalizeRole(session.role) !== "manager")
    return Response.json({ ok: false, error: "Only a manager can restore a backup." }, { status: 403 });
  const SHOP_ID = session.shopId;

  const url = new URL(req.url);
  const mode = url.searchParams.get("mode") === "replace" ? "replace" : "merge";
  if (mode === "replace" && url.searchParams.get("confirm") !== "REPLACE") {
    return Response.json(
      { ok: false, error: "A full replace must be confirmed." },
      { status: 400 },
    );
  }

  try {
    await ensureSchema();
  } catch {
    /* best-effort */
  }

  let parsed: { _format?: string; data?: Record<string, unknown[]> };
  try {
    parsed = await req.json();
  } catch {
    return Response.json({ ok: false, error: "That file isn't valid JSON." }, { status: 400 });
  }
  if (parsed?._format !== "oilpeaks-backup" || !parsed.data)
    return Response.json({ ok: false, error: "That doesn't look like an Oilpeaks backup file." }, { status: 400 });

  const d = parsed.data;
  const result: Record<string, Counts> = {};

  // Insert one row if its id isn't already present; a constraint conflict (e.g.
  // a clashing unique key) is counted as skipped, never fatal.
  /* eslint-disable @typescript-eslint/no-explicit-any */
  async function add(
    table: any,
    rows: unknown[],
    existingIds: Set<string>,
    stampShop: boolean,
    key: string,
  ) {
    const c = zero();
    for (const raw of rows ?? []) {
      const row = revive(raw as Record<string, unknown>);
      const id = String(row.id ?? "");
      if (!id || existingIds.has(id)) {
        c.skipped++;
        continue;
      }
      if (stampShop) row.shopId = SHOP_ID;
      try {
        await db.insert(table).values(row).onConflictDoNothing();
        existingIds.add(id);
        c.added++;
      } catch {
        c.skipped++;
      }
    }
    result[key] = c;
    return c;
  }

  async function idSet(table: any, shopScoped: boolean): Promise<Set<string>> {
    const rows = shopScoped
      ? await db.select({ id: table.id }).from(table).where(eq(table.shopId, SHOP_ID))
      : await db.select({ id: table.id }).from(table);
    return new Set(rows.map((r: { id: string }) => String(r.id)));
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  try {
    // ── Replace mode: wipe this shop's data first (FK-safe order). The shop
    //    profile row and user logins are deliberately left in place. ────────
    if (mode === "replace") {
      const invIds = [...(await idSet(invoices, true))];
      const purIds = [...(await idSet(purchases, true))];
      const custIds = [...(await idSet(customers, true))];
      if (invIds.length) await db.delete(invoiceItems).where(inArray(invoiceItems.invoiceId, invIds));
      if (purIds.length) await db.delete(purchaseItems).where(inArray(purchaseItems.purchaseId, purIds));
      if (custIds.length) await db.delete(vehicles).where(inArray(vehicles.customerId, custIds));
      await db.delete(supplierPayments).where(eq(supplierPayments.shopId, SHOP_ID));
      await db.delete(khataPayments).where(eq(khataPayments.shopId, SHOP_ID));
      await db.delete(invoices).where(eq(invoices.shopId, SHOP_ID));
      await db.delete(purchases).where(eq(purchases.shopId, SHOP_ID));
      await db.delete(expenses).where(eq(expenses.shopId, SHOP_ID));
      await db.delete(products).where(eq(products.shopId, SHOP_ID));
      await db.delete(customers).where(eq(customers.shopId, SHOP_ID));
      await db.delete(suppliers).where(eq(suppliers.shopId, SHOP_ID));
      await db.delete(categories).where(eq(categories.shopId, SHOP_ID));
      await db.delete(brands).where(eq(brands.shopId, SHOP_ID));
    }

    // ── Parents (shop-scoped) ────────────────────────────────────────────
    await add(categories, d.categories, await idSet(categories, true), true, "categories");
    await add(brands, d.brands, await idSet(brands, true), true, "brands");
    await add(products, d.products, await idSet(products, true), true, "products");
    await add(customers, d.customers, await idSet(customers, true), true, "customers");
    await add(suppliers, d.suppliers, await idSet(suppliers, true), true, "suppliers");
    await add(invoices, d.invoices, await idSet(invoices, true), true, "invoices");
    await add(expenses, d.expenses, await idSet(expenses, true), true, "expenses");
    await add(purchases, d.purchases, await idSet(purchases, true), true, "purchases");
    await add(supplierPayments, d.supplierPayments, await idSet(supplierPayments, true), true, "supplierPayments");
    await add(khataPayments, d.khataPayments, await idSet(khataPayments, true), true, "khataPayments");

    // ── Children (no shop_id) — only those whose parent is now this shop's ─
    const custIds = await idSet(customers, true);
    const invIds = await idSet(invoices, true);
    const purIds = await idSet(purchases, true);

    const vehRows = (d.vehicles ?? []).filter((r) => custIds.has(String((r as { customerId?: string }).customerId)));
    const invItemRows = (d.invoiceItems ?? []).filter((r) => invIds.has(String((r as { invoiceId?: string }).invoiceId)));
    const purItemRows = (d.purchaseItems ?? []).filter((r) => purIds.has(String((r as { purchaseId?: string }).purchaseId)));

    await add(vehicles, vehRows, await idSet(vehicles, false), false, "vehicles");
    await add(invoiceItems, invItemRows, await idSet(invoiceItems, false), false, "invoiceItems");
    await add(purchaseItems, purItemRows, await idSet(purchaseItems, false), false, "purchaseItems");

    const added = Object.values(result).reduce((s, c) => s + c.added, 0);
    const skipped = Object.values(result).reduce((s, c) => s + c.skipped, 0);
    return Response.json({ ok: true, mode, added, skipped, detail: result });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Restore failed", detail: result },
      { status: 500 },
    );
  }
}

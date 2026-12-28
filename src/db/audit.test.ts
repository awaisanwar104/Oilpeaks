import { describe, it, expect, beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";

/*
  Guards the activity-log contract that getAuditLog() relies on:
    - entries are scoped to the shop
    - entries come back newest-first
    - the columns the query selects exist with the expected shape
  Mirrors the table from ensure-schema and the SELECT from getAuditLog().
*/

let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE audit_log (
      id text PRIMARY KEY,
      shop_id text NOT NULL,
      user_id text,
      user_name text,
      action text NOT NULL,
      entity text,
      detail text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    INSERT INTO audit_log (id, shop_id, user_name, action, entity, detail, created_at) VALUES
      ('a1','shopA','awais','sale.create','OP-1','Rs 500','2026-01-01T10:00:00Z'),
      ('a2','shopA','ali','sale.void','OP-1','Rs 500 reversed','2026-01-02T10:00:00Z'),
      ('a3','shopB','other','sale.create','X-1','Rs 9','2026-01-03T10:00:00Z');
  `);
});

async function rows(shop: string) {
  const r = await pg.query<{ id: string; action: string; user_name: string }>(
    `SELECT id, action, user_name FROM audit_log WHERE shop_id = $1 ORDER BY created_at DESC LIMIT 200`,
    [shop],
  );
  return r.rows;
}

describe("activity log", () => {
  it("returns only the shop's own entries", async () => {
    const r = await rows("shopA");
    expect(r).toHaveLength(2);
    expect(r.every((x) => x.id !== "a3")).toBe(true);
  });

  it("orders entries newest-first", async () => {
    const r = await rows("shopA");
    expect(r[0].id).toBe("a2"); // Jan 2 before Jan 1
    expect(r[1].id).toBe("a1");
  });

  it("keeps the acting user's name with each entry", async () => {
    const r = await rows("shopA");
    expect(r[0].user_name).toBe("ali");
    expect(r[1].user_name).toBe("awais");
  });
});

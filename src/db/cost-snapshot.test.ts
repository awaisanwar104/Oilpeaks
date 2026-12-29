import { describe, it, expect, beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";

/*
  Guards the cost-of-goods formula after cost snapshots were added:
    cost per item = coalesce(nullif(invoice_items.unit_cost, 0), products.cost, 0)
  i.e. use the cost snapshotted at sale time; fall back to the product's current
  cost only for old rows (unit_cost = 0), so changing a product's cost later does
  NOT rewrite the profit of past sales.
*/

let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE products (id text PRIMARY KEY, cost double precision NOT NULL DEFAULT 0);
    CREATE TABLE invoices (id text PRIMARY KEY, total double precision NOT NULL, voided_at timestamptz);
    CREATE TABLE invoice_items (id text PRIMARY KEY, invoice_id text, product_id text, quantity integer, unit_cost double precision NOT NULL DEFAULT 0);

    -- product cost is NOW 500, but it was 300 when the old sale happened
    INSERT INTO products VALUES ('p1', 500);

    -- new sale: snapshotted the cost (300) at sale time
    INSERT INTO invoices VALUES ('i1', 1000, NULL);
    INSERT INTO invoice_items VALUES ('it1','i1','p1', 2, 300);

    -- legacy sale: no snapshot (unit_cost = 0) -> must fall back to current cost
    INSERT INTO invoices VALUES ('i2', 1000, NULL);
    INSERT INTO invoice_items VALUES ('it2','i2','p1', 1, 0);
  `);
});

async function cogs(where: string): Promise<number> {
  const r = await pg.query<{ v: number }>(`
    SELECT coalesce(sum(ii.quantity * coalesce(nullif(ii.unit_cost,0), p.cost, 0)),0) AS v
    FROM invoice_items ii
    JOIN invoices i ON ii.invoice_id = i.id
    LEFT JOIN products p ON ii.product_id = p.id
    WHERE i.voided_at IS NULL AND ${where}`);
  return Number(r.rows[0]?.v ?? 0);
}

describe("cost snapshot", () => {
  it("uses the snapshotted cost for a sale, not the product's current cost", async () => {
    expect(await cogs(`ii.id = 'it1'`)).toBe(600); // 2 × 300 (snapshot), not 2 × 500
  });

  it("falls back to the current product cost for legacy items (unit_cost = 0)", async () => {
    expect(await cogs(`ii.id = 'it2'`)).toBe(500); // 1 × 500 (current cost)
  });

  it("combines both correctly across the period", async () => {
    expect(await cogs(`true`)).toBe(1100); // 600 + 500
  });
});

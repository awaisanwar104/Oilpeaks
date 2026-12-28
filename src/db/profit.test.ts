import { describe, it, expect, beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";

/*
  Guards the Profit & Expenses math replicated from getProfitSummary():
    revenue      = sum(invoice.total) for non-voided sales
    cost of goods= sum(item.qty * product.cost); services (cost 0) are free
    gross profit = revenue - cogs
    net profit   = gross profit - expenses
  Voided sales must drop out of both revenue and cogs.
*/

let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE products (id text PRIMARY KEY, cost double precision NOT NULL DEFAULT 0);
    CREATE TABLE invoices (id text PRIMARY KEY, total double precision NOT NULL, voided_at timestamptz);
    CREATE TABLE invoice_items (id text PRIMARY KEY, invoice_id text, product_id text, quantity integer, amount double precision);
    CREATE TABLE expenses (id text PRIMARY KEY, amount double precision NOT NULL);

    INSERT INTO products VALUES ('p1', 300), ('svc', 0);
    -- Live sale: total 1000 = 2x p1 @ sale + 1 service
    INSERT INTO invoices VALUES ('i1', 1000, NULL);
    INSERT INTO invoice_items VALUES
      ('it1','i1','p1', 2, 800),
      ('it2','i1','svc',1, 200);
    -- Voided sale: must be excluded entirely
    INSERT INTO invoices VALUES ('i2', 500, now());
    INSERT INTO invoice_items VALUES ('it3','i2','p1', 1, 500);

    INSERT INTO expenses VALUES ('e1', 100);
  `);
});

async function one(q: string): Promise<number> {
  const r = await pg.query<{ v: number }>(q);
  return Number(r.rows[0]?.v ?? 0);
}

describe("profit summary", () => {
  it("computes cost of goods from sold items × product cost, excluding voided", async () => {
    const cogs = await one(`
      SELECT coalesce(sum(ii.quantity * coalesce(p.cost,0)),0) AS v
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      LEFT JOIN products p ON ii.product_id = p.id
      WHERE i.voided_at IS NULL`);
    expect(cogs).toBe(600); // 2 × 300; service adds 0; voided i2 excluded
  });

  it("nets out to revenue − cost of goods − expenses", async () => {
    const revenue = await one(`SELECT coalesce(sum(total),0) AS v FROM invoices WHERE voided_at IS NULL`);
    const cogs = await one(`
      SELECT coalesce(sum(ii.quantity * coalesce(p.cost,0)),0) AS v
      FROM invoice_items ii JOIN invoices i ON ii.invoice_id=i.id
      LEFT JOIN products p ON ii.product_id=p.id WHERE i.voided_at IS NULL`);
    const exp = await one(`SELECT coalesce(sum(amount),0) AS v FROM expenses`);
    expect(revenue).toBe(1000);
    expect(revenue - cogs).toBe(400); // gross profit
    expect(revenue - cogs - exp).toBe(300); // net profit
  });
});

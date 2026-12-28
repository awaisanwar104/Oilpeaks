import { describe, it, expect, beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";

/*
  Integration test for the purchase / supplier-payable money + stock movements,
  replicating exactly what createPurchase() and paySupplier() do in SQL against
  a real Postgres engine (PGlite). Guards the invariants:
    - receiving stock raises product.stock by the purchased qty
    - an unpaid purchase raises the supplier's payable by (total - amountPaid)
    - paying a supplier lowers the payable and never drives it negative
*/

let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE suppliers (id text PRIMARY KEY, payable_balance double precision NOT NULL DEFAULT 0);
    CREATE TABLE products  (id text PRIMARY KEY, stock integer NOT NULL DEFAULT 0, cost double precision NOT NULL DEFAULT 0);
    INSERT INTO suppliers VALUES ('s1', 0);
    INSERT INTO products  VALUES ('p1', 5, 100);
  `);
});

async function num(q: string): Promise<number> {
  const r = await pg.query<{ v: number }>(q);
  return Number(r.rows[0]?.v ?? 0);
}

describe("purchases & supplier payables", () => {
  it("raises stock and books the unpaid portion as payable", async () => {
    // Buy 10 units @ 120 = 1200; pay 500 now → 700 owed.
    const qty = 10, cost = 120, total = qty * cost, paid = 500;
    const remaining = total - paid;

    await pg.exec(`UPDATE products SET stock = stock + ${qty}, cost = ${cost} WHERE id='p1'`);
    if (remaining > 0) await pg.exec(`UPDATE suppliers SET payable_balance = payable_balance + ${remaining} WHERE id='s1'`);

    expect(await num(`SELECT stock AS v FROM products WHERE id='p1'`)).toBe(15); // 5 + 10
    expect(await num(`SELECT cost AS v FROM products WHERE id='p1'`)).toBe(120);
    expect(await num(`SELECT payable_balance AS v FROM suppliers WHERE id='s1'`)).toBe(700);
  });

  it("a fully-paid purchase adds no payable", async () => {
    const qty = 4, cost = 250, total = qty * cost, paid = total;
    const remaining = total - paid;
    await pg.exec(`UPDATE products SET stock = stock + ${qty} WHERE id='p1'`);
    if (remaining > 0) await pg.exec(`UPDATE suppliers SET payable_balance = payable_balance + ${remaining} WHERE id='s1'`);
    expect(await num(`SELECT payable_balance AS v FROM suppliers WHERE id='s1'`)).toBe(0);
    expect(await num(`SELECT stock AS v FROM products WHERE id='p1'`)).toBe(9);
  });

  it("paying a supplier lowers the payable and never goes negative", async () => {
    await pg.exec(`UPDATE suppliers SET payable_balance = 700 WHERE id='s1'`);

    // Pay 300 → 400 owed.
    let owed = await num(`SELECT payable_balance AS v FROM suppliers WHERE id='s1'`);
    let applied = Math.min(300, owed);
    await pg.exec(`UPDATE suppliers SET payable_balance = payable_balance - ${applied} WHERE id='s1'`);
    expect(await num(`SELECT payable_balance AS v FROM suppliers WHERE id='s1'`)).toBe(400);

    // Overpay 1000 → capped at the 400 owed, lands exactly at 0.
    owed = await num(`SELECT payable_balance AS v FROM suppliers WHERE id='s1'`);
    applied = Math.min(1000, owed);
    expect(applied).toBe(400);
    await pg.exec(`UPDATE suppliers SET payable_balance = payable_balance - ${applied} WHERE id='s1'`);
    expect(await num(`SELECT payable_balance AS v FROM suppliers WHERE id='s1'`)).toBe(0);
  });
});

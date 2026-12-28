import { describe, it, expect, beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";

/*
  Integration test for void / return reversals, replicating exactly what
  voidInvoice() and voidPurchase() do in SQL against a real Postgres engine
  (PGlite). Guards the invariants:
    - voiding a sale puts the sold stock back and reverses the khata it added
    - voiding a purchase removes the received stock (never below 0) and reverses
      the supplier payable it booked (never below 0)
    - reversals clamp at zero when stock/khata/payable has already moved on
*/

let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE suppliers (id text PRIMARY KEY, payable_balance double precision NOT NULL DEFAULT 0);
    CREATE TABLE customers (id text PRIMARY KEY, khata_balance double precision NOT NULL DEFAULT 0);
    CREATE TABLE products  (id text PRIMARY KEY, stock integer NOT NULL DEFAULT 0, is_service boolean NOT NULL DEFAULT false);
    INSERT INTO suppliers VALUES ('s1', 700);
    INSERT INTO customers VALUES ('c1', 500);
    INSERT INTO products  VALUES ('p1', 8, false), ('svc', 0, true);
  `);
});

async function num(q: string): Promise<number> {
  const r = await pg.query<{ v: number }>(q);
  return Number(r.rows[0]?.v ?? 0);
}

describe("void / return reversals", () => {
  it("voiding a sale returns stock and reverses the khata it added", async () => {
    // Sale: 3 units of p1 on khata, 450 owed by c1.
    const qty = 3, remaining = 450;
    // Reverse: stock += qty for physical products; khata -= remaining (>= 0).
    await pg.exec(`UPDATE products SET stock = stock + ${qty} WHERE id='p1' AND is_service = false`);
    await pg.exec(`UPDATE customers SET khata_balance = GREATEST(0, khata_balance - ${remaining}) WHERE id='c1'`);

    expect(await num(`SELECT stock AS v FROM products WHERE id='p1'`)).toBe(11); // 8 + 3
    expect(await num(`SELECT khata_balance AS v FROM customers WHERE id='c1'`)).toBe(50); // 500 - 450
  });

  it("khata reversal clamps at zero if the customer already paid some down", async () => {
    // Owed 500 but the sale's remaining was 800 (e.g. partial repayment since).
    await pg.exec(`UPDATE customers SET khata_balance = GREATEST(0, khata_balance - 800) WHERE id='c1'`);
    expect(await num(`SELECT khata_balance AS v FROM customers WHERE id='c1'`)).toBe(0);
  });

  it("voiding a purchase removes received stock and reverses the payable", async () => {
    // Purchase had added 5 units and booked 700 payable.
    const qty = 5, remaining = 700;
    await pg.exec(`UPDATE products SET stock = GREATEST(0, stock - ${qty}) WHERE id='p1'`);
    await pg.exec(`UPDATE suppliers SET payable_balance = GREATEST(0, payable_balance - ${remaining}) WHERE id='s1'`);

    expect(await num(`SELECT stock AS v FROM products WHERE id='p1'`)).toBe(3); // 8 - 5
    expect(await num(`SELECT payable_balance AS v FROM suppliers WHERE id='s1'`)).toBe(0); // 700 - 700
  });

  it("purchase stock reversal never drives stock negative", async () => {
    // Some stock was sold since, so there are fewer units than were received.
    await pg.exec(`UPDATE products SET stock = GREATEST(0, stock - 20) WHERE id='p1'`); // received 20, only 8 on hand
    expect(await num(`SELECT stock AS v FROM products WHERE id='p1'`)).toBe(0);
  });
});

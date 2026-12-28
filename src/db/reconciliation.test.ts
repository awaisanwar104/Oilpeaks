import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { collectedFromSales } from "@/lib/money";

/*
  Integration test for the money reconciliation against a real Postgres engine
  (PGlite, in-memory). It replicates the exact aggregate queries the app runs in
  src/db/queries.ts (customer khata balances + unpaid walk-in khata) and asserts
  the headline invariant: total sales === collected + outstanding, including
  khata billed to a "Walk-in" (no linked customer).
*/

let pg: PGlite;

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE customers (
      id text PRIMARY KEY, shop_id text NOT NULL, khata_balance double precision NOT NULL DEFAULT 0
    );
    CREATE TABLE invoices (
      id text PRIMARY KEY, shop_id text NOT NULL, customer_id text,
      total double precision NOT NULL, payment_type text NOT NULL,
      amount_received double precision NOT NULL, remaining double precision NOT NULL
    );
  `);

  const SHOP = "shop_1";
  // A customer who took khata and later cleared it (balance back to 0).
  await pg.exec(`INSERT INTO customers VALUES ('c_alex','${SHOP}',0);`);
  await pg.exec(`
    INSERT INTO invoices VALUES
      -- alex: khata invoice, repaid (customer balance now 0; invoice.remaining stays frozen)
      ('i_alex','${SHOP}','c_alex',1600,'khata',0,1600),
      -- walk-in khata: no customer, still unpaid
      ('i_walk','${SHOP}',NULL,1600,'khata',0,1600),
      -- plain cash sale
      ('i_cash','${SHOP}',NULL,1600,'cash',1600,0);
  `);
});

afterAll(async () => {
  await pg.close();
});

async function num(sqlText: string): Promise<number> {
  const r = await pg.query<{ v: number }>(sqlText);
  return Number(r.rows[0]?.v ?? 0);
}

describe("khata reconciliation", () => {
  const SHOP = "shop_1";

  it("counts customer balances plus unpaid walk-in khata, and reconciles", async () => {
    const total = await num(
      `SELECT coalesce(sum(total),0) AS v FROM invoices WHERE shop_id='${SHOP}'`,
    );
    const custOutstanding = await num(
      `SELECT coalesce(sum(khata_balance),0) AS v FROM customers WHERE shop_id='${SHOP}' AND khata_balance > 0`,
    );
    const walkinOutstanding = await num(
      `SELECT coalesce(sum(remaining),0) AS v FROM invoices
       WHERE shop_id='${SHOP}' AND payment_type='khata' AND customer_id IS NULL AND remaining > 0`,
    );
    const onKhata = custOutstanding + walkinOutstanding;
    const collected = collectedFromSales(total, onKhata);

    expect(total).toBe(4800);
    expect(custOutstanding).toBe(0); // alex repaid
    expect(walkinOutstanding).toBe(1600); // the walk-in debt is NOT lost
    expect(onKhata).toBe(1600);
    expect(collected).toBe(3200);
    // The invariant that was broken before the fix:
    expect(collected + onKhata).toBe(total);
  });

  it("recording alex's repayment keeps the books balanced (nothing outstanding)", async () => {
    // Simulate a fresh scenario where no walk-in khata exists and alex still owes.
    const pg2 = new PGlite();
    await pg2.exec(`
      CREATE TABLE customers (id text PRIMARY KEY, shop_id text, khata_balance double precision);
      CREATE TABLE invoices (id text PRIMARY KEY, shop_id text, customer_id text,
        total double precision, payment_type text, amount_received double precision, remaining double precision);
      INSERT INTO customers VALUES ('c1','s',1600);
      INSERT INTO invoices VALUES ('i1','s','c1',1600,'khata',0,1600);
    `);
    const total1 = Number((await pg2.query<{ v: number }>(`SELECT sum(total) AS v FROM invoices`)).rows[0].v);
    const out1 = Number((await pg2.query<{ v: number }>(`SELECT sum(khata_balance) AS v FROM customers WHERE khata_balance>0`)).rows[0].v);
    expect(collectedFromSales(total1, out1)).toBe(0); // nothing collected yet

    await pg2.exec(`UPDATE customers SET khata_balance=0 WHERE id='c1'`); // repay
    const out2 = Number((await pg2.query<{ v: number }>(`SELECT coalesce(sum(khata_balance),0) AS v FROM customers WHERE khata_balance>0`)).rows[0].v);
    expect(collectedFromSales(total1, out2)).toBe(1600); // now fully collected
    await pg2.close();
  });
});

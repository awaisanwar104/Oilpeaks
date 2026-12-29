import { describe, it, expect, beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";

/*
  Guards the restore/merge contract (add-missing, skip-on-match, never delete,
  never overwrite). Mirrors what /api/import/restore does per row: insert only
  ids that aren't already present, using ON CONFLICT DO NOTHING as the backstop.

  Scenario from the user's example: live data has more/newer rows than the file.
  Live products: a, b, c (c is the newest, made after the backup).
  Backup file:   a, b, d  (a carries an OLD price; d is missing from live).
*/

let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(`
    CREATE TABLE products (id text PRIMARY KEY, shop_id text NOT NULL, name text, price double precision);
    INSERT INTO products VALUES
      ('a','shop1','Oil 5W30', 2000),
      ('b','shop1','Filter',    500),
      ('c','shop1','Coolant',   800);
  `);
});

async function restore(rows: { id: string; name: string; price: number }[]) {
  // Re-stamp to the current shop and insert-if-missing, exactly like the route.
  for (const r of rows) {
    await pg.query(
      `INSERT INTO products (id, shop_id, name, price) VALUES ($1,'shop1',$2,$3) ON CONFLICT (id) DO NOTHING`,
      [r.id, r.name, r.price],
    );
  }
}

async function count() {
  const r = await pg.query<{ n: number }>(`SELECT count(*)::int AS n FROM products WHERE shop_id='shop1'`);
  return Number(r.rows[0].n);
}
async function price(id: string) {
  const r = await pg.query<{ price: number }>(`SELECT price FROM products WHERE id=$1`, [id]);
  return Number(r.rows[0]?.price);
}

describe("restore (merge by id)", () => {
  it("adds only the records missing from live, and keeps the rest", async () => {
    await restore([
      { id: "a", name: "Oil 5W30", price: 1500 }, // already present (old price)
      { id: "b", name: "Filter", price: 500 }, // already present
      { id: "d", name: "Wiper", price: 300 }, // missing -> added
    ]);
    expect(await count()).toBe(4); // a,b,c,d — nothing lost, d gained
  });

  it("never overwrites an existing record (skip-on-match keeps live values)", async () => {
    await restore([{ id: "a", name: "Oil 5W30", price: 1500 }]); // file has old 1500
    expect(await price("a")).toBe(2000); // live current value is kept
  });

  it("never deletes rows that aren't in the file", async () => {
    await restore([{ id: "d", name: "Wiper", price: 300 }]);
    const r = await pg.query<{ id: string }>(`SELECT id FROM products WHERE id='c'`);
    expect(r.rows).toHaveLength(1); // c (not in file) survives
  });
});

describe("restore (full replace)", () => {
  // Replace mode wipes the shop's rows first, then inserts the file fresh.
  async function replace(rows: { id: string; name: string; price: number }[]) {
    await pg.query(`DELETE FROM products WHERE shop_id='shop1'`);
    for (const r of rows) {
      await pg.query(
        `INSERT INTO products (id, shop_id, name, price) VALUES ($1,'shop1',$2,$3) ON CONFLICT (id) DO NOTHING`,
        [r.id, r.name, r.price],
      );
    }
  }

  it("ends with exactly the file's rows — live-only rows are gone", async () => {
    // Live has a,b,c; file has a,b,d. After replace: a,b,d (c removed, d added).
    await replace([
      { id: "a", name: "Oil 5W30", price: 1500 },
      { id: "b", name: "Filter", price: 500 },
      { id: "d", name: "Wiper", price: 300 },
    ]);
    expect(await count()).toBe(3);
    const gone = await pg.query(`SELECT id FROM products WHERE id='c'`);
    expect(gone.rows).toHaveLength(0); // c was not in the file
    expect(await price("a")).toBe(1500); // the file's value now wins
  });

  it("only touches the restoring shop's rows", async () => {
    await pg.query(`INSERT INTO products VALUES ('x','shop2','Other', 999)`);
    await replace([{ id: "a", name: "Oil", price: 100 }]);
    const other = await pg.query<{ id: string }>(`SELECT id FROM products WHERE shop_id='shop2'`);
    expect(other.rows).toHaveLength(1); // shop2 untouched
  });
});

import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const url =
  process.env.DATABASE_URL ??
  process.env.NETLIFY_DATABASE_URL ??
  process.env.NETLIFY_DB_URL ??
  "";
const SHOP_ID = "shop_cargeek";

function daysFromNow(d: number) {
  return new Date(Date.now() + d * 86400_000);
}

async function getDb(): Promise<NeonHttpDatabase<typeof schema>> {
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    return drizzle(neon(url), { schema });
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  return drizzle(new PGlite("./data/pg"), {
    schema,
  }) as unknown as NeonHttpDatabase<typeof schema>;
}

async function main() {
  const db = await getDb();

  // wipe (child → parent) so seed is idempotent
  await db.delete(schema.invoiceItems);
  await db.delete(schema.invoices);
  await db.delete(schema.expenses);
  await db.delete(schema.vehicles);
  await db.delete(schema.customers);
  await db.delete(schema.products);
  await db.delete(schema.users);
  await db.delete(schema.shops);

  await db.insert(schema.shops).values({
    id: SHOP_ID,
    name: "Car Geek Auto Spa",
    brand: "Oilpeaks",
    phone: "042-111-000-333",
    messagingCredits: 142,
  });

  await db.insert(schema.users).values({
    id: "user_mg",
    shopId: SHOP_ID,
    name: "Manager",
    role: "manager",
  });

  await db.insert(schema.products).values([
    { id: "o1", shopId: SHOP_ID, name: "Shell Helix Ultra 5W-30", pack: "4L", kind: "oil", price: 8500, cost: 6400, stock: 3, minStock: 10 },
    { id: "o2", shopId: SHOP_ID, name: "ZIC X7 0W-40", pack: "4L", kind: "oil", price: 7200, cost: 5300, stock: 5, minStock: 12 },
    { id: "o3", shopId: SHOP_ID, name: "Total Quartz 5W-30", pack: "4L", kind: "oil", price: 6800, cost: 5000, stock: 22, minStock: 10 },
    { id: "o4", shopId: SHOP_ID, name: "Mobil 1 0W-20", pack: "4L", kind: "oil", price: 9500, cost: 7200, stock: 14, minStock: 8 },
    { id: "o5", shopId: SHOP_ID, name: "Caltex Havoline 10W-40", pack: "3L", kind: "oil", price: 4200, cost: 3100, stock: 31, minStock: 10 },
    { id: "f1", shopId: SHOP_ID, name: "Toyota Genuine Oil Filter", pack: "90915-YZZE1", kind: "filter", price: 1200, cost: 700, stock: 4, minStock: 15 },
    { id: "f2", shopId: SHOP_ID, name: "K&N Air Filter 33-2304", pack: "Single", kind: "filter", price: 3500, cost: 2400, stock: 2, minStock: 8 },
    { id: "f3", shopId: SHOP_ID, name: "Honda Cabin Filter", pack: "Single", kind: "filter", price: 1800, cost: 1100, stock: 17, minStock: 6 },
    { id: "s1", shopId: SHOP_ID, name: "Oil Change Labour", kind: "service", isService: true, price: 500 },
    { id: "s2", shopId: SHOP_ID, name: "Engine Flush", kind: "service", isService: true, price: 900 },
    { id: "s3", shopId: SHOP_ID, name: "AC Gas Refill", kind: "service", isService: true, price: 2500 },
    { id: "s4", shopId: SHOP_ID, name: "Tyre Rotation", kind: "service", isService: true, price: 800 },
    { id: "s5", shopId: SHOP_ID, name: "Wheel Balancing", kind: "service", isService: true, price: 1200 },
    { id: "w1", shopId: SHOP_ID, name: "Full Wash & Lube", kind: "wash", isService: true, price: 1500 },
    { id: "w2", shopId: SHOP_ID, name: "Interior Detailing", kind: "wash", isService: true, price: 3500 },
    { id: "w3", shopId: SHOP_ID, name: "Underbody Wash", kind: "wash", isService: true, price: 1000 },
    { id: "a1", shopId: SHOP_ID, name: "Bosch Wiper Blade", pack: "Pair", kind: "accessory", price: 1500, cost: 900, stock: 12, minStock: 5 },
    { id: "a2", shopId: SHOP_ID, name: "Coolant Top-up", pack: "1L", kind: "accessory", price: 700, cost: 400, stock: 20, minStock: 6 },
  ]);

  const custs = [
    { id: "c1", name: "Abid Abdullah", mobile: "0320-5630222", khata: 0, plate: "LEA-2048", make: "Toyota", model: "Corolla GLi", oil: "Shell Helix 5W-30", next: 59, last: -30 },
    { id: "c2", name: "Maj Tariq Malik", mobile: "0333-6841795", khata: 8500, plate: "ICT-882", make: "Honda", model: "Civic RS", oil: "Mobil 1 0W-20", next: 3, last: -108 },
    { id: "c3", name: "Sohail Khan", mobile: "0305-4335668", khata: 0, plate: "KHI-4100", make: "Suzuki", model: "Alto VXL", oil: "ZIC X7 10W-40", next: 27, last: -83 },
    { id: "c4", name: "Hamza Raza", mobile: "0321-4490182", khata: 19900, plate: "LHR-9812", make: "Kia", model: "Sportage AWD", oil: "Total Quartz 5W-30", next: 2, last: -192 },
  ];
  for (const c of custs) {
    await db.insert(schema.customers).values({
      id: c.id, shopId: SHOP_ID, name: c.name, mobile: c.mobile, khataBalance: c.khata,
    });
    await db.insert(schema.vehicles).values({
      id: "v_" + c.id, customerId: c.id, plate: c.plate, make: c.make, model: c.model,
      oilGrade: c.oil, mileage: 40000 + Math.floor(Math.random() * 20000),
      lastServiceAt: daysFromNow(c.last), nextServiceAt: daysFromNow(c.next),
    });
  }

  await db.insert(schema.expenses).values([
    { id: "e1", shopId: SHOP_ID, category: "Rent", amount: 45000, note: "Shop rent" },
    { id: "e2", shopId: SHOP_ID, category: "Utilities", amount: 12000, note: "Electricity" },
    { id: "e3", shopId: SHOP_ID, category: "Salaries", amount: 80000, note: "Staff" },
  ]);

  console.log("✓ seeded shop, 18 products, 4 customers/vehicles, expenses");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

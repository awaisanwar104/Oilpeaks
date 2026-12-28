"use server";

import { randomUUID } from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products, categories, brands } from "@/db/schema";
import { requireShopId, assertManager } from "@/lib/auth";

export type ProductInput = {
  id?: string;
  name: string;
  pack: string | null;
  categoryId: string | null;
  brandId: string | null;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
};

export type ActionResult = { ok: boolean; error?: string };

function revalidate() {
  revalidatePath("/products");
  revalidatePath("/dashboard");
  revalidatePath("/pos");
  revalidatePath("/analytics");
}

function slug(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, "-") || "item";
}

async function categoryFor(shopId: string, categoryId: string | null) {
  if (!categoryId) return null;
  const [c] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.shopId, shopId)));
  return c ?? null;
}

export async function saveProduct(input: ProductInput): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Name is required" };

    const cat = await categoryFor(SHOP_ID, input.categoryId);
    const isService = cat?.isService ?? false;
    const values = {
      shopId: SHOP_ID,
      name,
      pack: input.pack?.trim() || null,
      categoryId: cat?.id ?? null,
      brandId: input.brandId || null,
      kind: cat ? slug(cat.name) : "item",
      isService,
      price: Number(input.price) || 0,
      cost: isService ? 0 : Number(input.cost) || 0,
      stock: isService ? 0 : Math.max(0, Math.trunc(Number(input.stock) || 0)),
      minStock: isService ? 0 : Math.max(0, Math.trunc(Number(input.minStock) || 0)),
    };

    if (input.id) {
      await db
        .update(products)
        .set(values)
        .where(and(eq(products.id, input.id), eq(products.shopId, SHOP_ID)));
    } else {
      await db.insert(products).values({ id: randomUUID(), ...values });
    }
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adjustStock(
  id: string,
  delta: number,
): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const d = Math.trunc(Number(delta) || 0);
    if (!d) return { ok: false, error: "Enter a quantity" };
    await db
      .update(products)
      .set({ stock: sql`GREATEST(0, ${products.stock} + ${d})` })
      .where(and(eq(products.id, id), eq(products.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  try {
    const SHOP_ID = (await assertManager()).shopId;
    await db
      .delete(products)
      .where(and(eq(products.id, id), eq(products.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch {
    // Most likely a FK: the product is referenced by an invoice line.
    return {
      ok: false,
      error:
        "Can't delete — this product is used on past invoices. Set its stock to 0 instead.",
    };
  }
}

/* ---------------- Categories ---------------- */

export async function createCategory(
  name: string,
  isService: boolean,
): Promise<ActionResult & { id?: string }> {
  try {
    const SHOP_ID = await requireShopId();
    const n = name?.trim();
    if (!n) return { ok: false, error: "Category name is required" };
    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(eq(categories.shopId, SHOP_ID), sql`lower(${categories.name}) = ${n.toLowerCase()}`),
      );
    if (existing[0]) return { ok: true, id: existing[0].id };
    const id = randomUUID();
    await db.insert(categories).values({ id, shopId: SHOP_ID, name: n, isService, sortOrder: 100 });
    revalidate();
    revalidatePath("/settings");
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function renameCategory(id: string, name: string): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const n = name?.trim();
    if (!n) return { ok: false, error: "Name is required" };
    await db
      .update(categories)
      .set({ name: n })
      .where(and(eq(categories.id, id), eq(categories.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    const [used] = await db
      .select({ c: sql<number>`count(*)` })
      .from(products)
      .where(and(eq(products.categoryId, id), eq(products.shopId, SHOP_ID)));
    if (Number(used.c) > 0)
      return {
        ok: false,
        error: `In use by ${used.c} product(s). Move them to another category first.`,
      };
    await db
      .delete(categories)
      .where(and(eq(categories.id, id), eq(categories.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/* ---------------- Brands ---------------- */

export async function createBrand(name: string): Promise<ActionResult & { id?: string }> {
  try {
    const SHOP_ID = await requireShopId();
    const n = name?.trim();
    if (!n) return { ok: false, error: "Brand name is required" };
    const existing = await db
      .select({ id: brands.id })
      .from(brands)
      .where(and(eq(brands.shopId, SHOP_ID), sql`lower(${brands.name}) = ${n.toLowerCase()}`));
    if (existing[0]) return { ok: true, id: existing[0].id };
    const id = randomUUID();
    await db.insert(brands).values({ id, shopId: SHOP_ID, name: n });
    revalidate();
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteBrand(id: string): Promise<ActionResult> {
  try {
    const SHOP_ID = await requireShopId();
    await db
      .update(products)
      .set({ brandId: null })
      .where(and(eq(products.brandId, id), eq(products.shopId, SHOP_ID)));
    await db.delete(brands).where(and(eq(brands.id, id), eq(brands.shopId, SHOP_ID)));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/* ---------------- Bulk CSV import ---------------- */

export type ImportRow = {
  name: string;
  category: string;
  brand: string;
  pack: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
};

export type ImportResult = ActionResult & {
  inserted?: number;
  updated?: number;
  categoriesCreated?: number;
  brandsCreated?: number;
};

export async function importProducts(rows: ImportRow[]): Promise<ImportResult> {
  try {
    const SHOP_ID = await requireShopId();
    const clean = rows
      .map((r) => ({ ...r, name: (r.name || "").trim() }))
      .filter((r) => r.name);
    if (clean.length === 0) return { ok: false, error: "No valid rows to import" };
    if (clean.length > 5000) return { ok: false, error: "Too many rows (max 5000)" };

    // Preload this shop's categories, brands and existing products (by name).
    const [cats, brs, existing] = await Promise.all([
      db.select().from(categories).where(eq(categories.shopId, SHOP_ID)),
      db.select().from(brands).where(eq(brands.shopId, SHOP_ID)),
      db.select().from(products).where(eq(products.shopId, SHOP_ID)),
    ]);
    const catByName = new Map(cats.map((c) => [c.name.toLowerCase(), c]));
    const brandByName = new Map(brs.map((b) => [b.name.toLowerCase(), b]));
    const prodByName = new Map(existing.map((p) => [p.name.toLowerCase(), p]));

    let inserted = 0;
    let updated = 0;
    let categoriesCreated = 0;
    let brandsCreated = 0;

    for (const r of clean) {
      // Resolve / create category.
      let cat = r.category ? catByName.get(r.category.trim().toLowerCase()) : undefined;
      if (r.category && !cat) {
        const id = randomUUID();
        const isSvc = /service|wash|labou?r/i.test(r.category);
        const rec = { id, shopId: SHOP_ID, name: r.category.trim(), isService: isSvc, sortOrder: 100 };
        await db.insert(categories).values(rec);
        cat = rec;
        catByName.set(rec.name.toLowerCase(), rec);
        categoriesCreated++;
      }
      // Resolve / create brand.
      let brand = r.brand ? brandByName.get(r.brand.trim().toLowerCase()) : undefined;
      if (r.brand && !brand) {
        const id = randomUUID();
        const rec = { id, shopId: SHOP_ID, name: r.brand.trim() };
        await db.insert(brands).values(rec);
        brand = rec;
        brandByName.set(rec.name.toLowerCase(), rec);
        brandsCreated++;
      }

      const isService = cat?.isService ?? false;
      const values = {
        pack: r.pack?.trim() || null,
        categoryId: cat?.id ?? null,
        brandId: brand?.id ?? null,
        kind: cat ? slug(cat.name) : "item",
        isService,
        price: Number(r.price) || 0,
        cost: isService ? 0 : Number(r.cost) || 0,
        stock: isService ? 0 : Math.max(0, Math.trunc(Number(r.stock) || 0)),
        minStock: isService ? 0 : Math.max(0, Math.trunc(Number(r.minStock) || 0)),
      };

      const match = prodByName.get(r.name.toLowerCase());
      if (match) {
        await db
          .update(products)
          .set(values)
          .where(and(eq(products.id, match.id), eq(products.shopId, SHOP_ID)));
        updated++;
      } else {
        const id = randomUUID();
        await db.insert(products).values({ id, shopId: SHOP_ID, name: r.name, ...values });
        prodByName.set(r.name.toLowerCase(), { id, name: r.name } as typeof existing[number]);
        inserted++;
      }
    }

    revalidate();
    return { ok: true, inserted, updated, categoriesCreated, brandsCreated };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Import failed" };
  }
}

"use server";

import { randomUUID } from "crypto";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products } from "@/db/schema";

const SHOP_ID = "shop_cargeek";

export type ProductInput = {
  id?: string;
  name: string;
  pack: string | null;
  kind: string;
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

export async function saveProduct(input: ProductInput): Promise<ActionResult> {
  try {
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Name is required" };

    const isService = ["service", "wash"].includes(input.kind);
    const values = {
      shopId: SHOP_ID,
      name,
      pack: input.pack?.trim() || null,
      kind: input.kind,
      isService,
      price: Number(input.price) || 0,
      cost: isService ? 0 : Number(input.cost) || 0,
      stock: isService ? 0 : Math.max(0, Math.trunc(Number(input.stock) || 0)),
      minStock: isService ? 0 : Math.max(0, Math.trunc(Number(input.minStock) || 0)),
    };

    if (input.id) {
      await db.update(products).set(values).where(eq(products.id, input.id));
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
    const d = Math.trunc(Number(delta) || 0);
    if (!d) return { ok: false, error: "Enter a quantity" };
    await db
      .update(products)
      .set({ stock: sql`GREATEST(0, ${products.stock} + ${d})` })
      .where(eq(products.id, id));
    revalidate();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  try {
    await db.delete(products).where(eq(products.id, id));
    revalidate();
    return { ok: true };
  } catch (e) {
    // Most likely a FK: the product is referenced by an invoice line.
    return {
      ok: false,
      error:
        "Can't delete — this product is used on past invoices. Set its stock to 0 instead.",
    };
  }
}

"use server";

import { randomUUID } from "crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { invoices, invoiceItems, products, customers, vehicles } from "@/db/schema";
import { requireShopId } from "@/lib/auth";

export type PosCustomerResult =
  | {
      ok: true;
      customer: {
        id: string;
        name: string;
        mobile: string;
        plate: string;
        vehicle: string;
        lastService: string;
        khataBalance: number;
      };
    }
  | { ok: false; error: string };

/** Create a customer (and optional vehicle) from the POS and return it,
 *  so the sale can be attached to them immediately. */
export async function createPosCustomer(input: {
  name: string;
  mobile?: string | null;
  plate?: string | null;
  make?: string | null;
  model?: string | null;
  openingKhata?: number;
}): Promise<PosCustomerResult> {
  try {
    const SHOP_ID = await requireShopId();
    const name = input.name?.trim();
    if (!name) return { ok: false, error: "Customer name is required" };

    const customerId = randomUUID();
    const khata = Math.max(0, Number(input.openingKhata) || 0);
    await db.insert(customers).values({
      id: customerId,
      shopId: SHOP_ID,
      name,
      mobile: input.mobile?.trim() || null,
      khataBalance: khata,
    });

    const plate = input.plate?.trim() || "";
    const make = input.make?.trim() || "";
    const model = input.model?.trim() || "";
    if (plate) {
      await db.insert(vehicles).values({
        id: randomUUID(),
        customerId,
        plate,
        make: make || null,
        model: model || null,
      });
    }

    revalidatePath("/vehicles");
    revalidatePath("/dashboard");
    revalidatePath("/pos");
    revalidatePath("/analytics");
    revalidatePath("/incomes");

    return {
      ok: true,
      customer: {
        id: customerId,
        name,
        mobile: input.mobile?.trim() || "",
        plate,
        vehicle: [make, model].filter(Boolean).join(" "),
        lastService: "—",
        khataBalance: khata,
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

export type NewInvoiceInput = {
  customerId: string | null;
  customerName: string | null;
  items: { productId: string; name: string; price: number; quantity: number }[];
  discount: number;
  paymentType: "cash" | "khata";
  amountReceived: number;
};

export type NewInvoiceResult = {
  ok: boolean;
  id?: string;
  number?: string;
  total?: number;
  remaining?: number;
  error?: string;
};

export async function createInvoice(
  input: NewInvoiceInput,
): Promise<NewInvoiceResult> {
  try {
    const SHOP_ID = await requireShopId();
    if (!input.items.length) return { ok: false, error: "No items" };

    // Stock check: never sell more of a physical product than is in stock.
    const ids = [...new Set(input.items.map((i) => i.productId))];
    const stockRows = await db
      .select({
        id: products.id,
        name: products.name,
        stock: products.stock,
        isService: products.isService,
      })
      .from(products)
      .where(and(eq(products.shopId, SHOP_ID), inArray(products.id, ids)));
    const stockById = new Map(stockRows.map((r) => [r.id, r]));
    // Sum requested quantity per product (same item can appear once, but be safe).
    const wanted = new Map<string, number>();
    for (const it of input.items) {
      wanted.set(it.productId, (wanted.get(it.productId) ?? 0) + it.quantity);
    }
    for (const [pid, qty] of wanted) {
      const p = stockById.get(pid);
      if (p && !p.isService && qty > p.stock) {
        return {
          ok: false,
          error: `Not enough stock for ${p.name} — only ${p.stock} left.`,
        };
      }
    }

    const subtotal = input.items.reduce(
      (s, i) => s + i.price * i.quantity,
      0,
    );
    const discount = Math.max(0, input.discount || 0);
    const total = Math.max(0, subtotal - discount);
    const received =
      input.paymentType === "khata"
        ? Math.max(0, Math.min(input.amountReceived || 0, total))
        : total;
    const remaining = Math.max(0, total - received);

    const id = randomUUID();
    const number = "INV-" + Math.floor(10000 + Math.random() * 90000);

    // Only attach a customer that actually belongs to this shop.
    let customerId: string | null = null;
    if (input.customerId) {
      const [owned] = await db
        .select({ id: customers.id })
        .from(customers)
        .where(and(eq(customers.id, input.customerId), eq(customers.shopId, SHOP_ID)));
      customerId = owned?.id ?? null;
    }

    // Khata (credit) must belong to a customer, otherwise the unpaid amount
    // would have no one to collect it from.
    if (input.paymentType === "khata" && remaining > 0 && !customerId) {
      return {
        ok: false,
        error: "Select or add a customer before putting a sale on Khata.",
      };
    }

    await db.insert(invoices).values({
      id,
      shopId: SHOP_ID,
      number,
      customerId,
      customerName: input.customerName ?? "Walk-in",
      subtotal,
      discount,
      total,
      paymentType: input.paymentType,
      amountReceived: received,
      remaining,
    });

    for (const it of input.items) {
      await db.insert(invoiceItems).values({
        id: randomUUID(),
        invoiceId: id,
        productId: it.productId,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        amount: it.price * it.quantity,
      });
      // decrement stock for physical products, never below zero
      await db
        .update(products)
        .set({ stock: sql`GREATEST(0, ${products.stock} - ${it.quantity})` })
        .where(
          sql`${products.id} = ${it.productId} AND ${products.isService} = false AND ${products.shopId} = ${SHOP_ID}`,
        );
    }

    // add unpaid remainder to the customer's Khata
    if (remaining > 0 && customerId) {
      await db
        .update(customers)
        .set({ khataBalance: sql`${customers.khataBalance} + ${remaining}` })
        .where(
          and(eq(customers.id, customerId), eq(customers.shopId, SHOP_ID)),
        );
    }

    revalidatePath("/dashboard");
    revalidatePath("/products");
    revalidatePath("/pos");
    revalidatePath("/analytics");
    revalidatePath("/incomes");

    return { ok: true, id, number, total, remaining };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

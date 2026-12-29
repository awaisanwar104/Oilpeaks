"use server";

import { randomUUID } from "crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { invoices, invoiceItems, products, customers, vehicles, shops } from "@/db/schema";
import { requireShopId, assertManager } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { log } from "@/lib/logger";
import { computeInvoice } from "@/lib/money";
import { pkr } from "@/lib/utils";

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
  /** Client-generated id so a retry/double-tap doesn't create a second sale. */
  clientRef?: string | null;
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

    // Idempotency: if this exact sale was already recorded (same clientRef),
    // return the original invoice instead of billing again.
    const clientRef = input.clientRef?.trim() || null;
    if (clientRef) {
      const prior = await existingInvoice(SHOP_ID, clientRef);
      if (prior) return prior;
    }

    // Stock check: never sell more of a physical product than is in stock.
    const ids = [...new Set(input.items.map((i) => i.productId))];
    const stockRows = await db
      .select({
        id: products.id,
        name: products.name,
        stock: products.stock,
        isService: products.isService,
        cost: products.cost,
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

    // Tax rate comes from the shop setting, never the client — the client only
    // displays it. Default 0 means no tax line.
    const [shopRow] = await db
      .select({ taxPercent: shops.taxPercent })
      .from(shops)
      .where(eq(shops.id, SHOP_ID));

    const { subtotal, discount, tax, total, received, remaining } = computeInvoice({
      items: input.items,
      discount: input.discount,
      paymentType: input.paymentType,
      amountReceived: input.amountReceived,
      taxPercent: shopRow?.taxPercent ?? 0,
    });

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

    try {
      await db.insert(invoices).values({
        id,
        shopId: SHOP_ID,
        number,
        customerId,
        customerName: input.customerName ?? "Walk-in",
        subtotal,
        discount,
        tax,
        total,
        paymentType: input.paymentType,
        amountReceived: received,
        remaining,
        clientRef,
      });
    } catch (e) {
      // Unique (shop_id, client_ref) violation = a concurrent request already
      // recorded this sale. Return that one; don't double-apply side effects.
      if (clientRef && /duplicate key|unique/i.test(e instanceof Error ? e.message : String(e))) {
        const prior = await existingInvoice(SHOP_ID, clientRef);
        if (prior) return prior;
      }
      throw e;
    }

    for (const it of input.items) {
      await db.insert(invoiceItems).values({
        id: randomUUID(),
        invoiceId: id,
        productId: it.productId,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        amount: it.price * it.quantity,
        // Snapshot the product's current cost for exact historical profit.
        unitCost: stockById.get(it.productId)?.cost ?? 0,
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

    await recordAudit("sale.create", {
      entity: number,
      detail: `${pkr(total)}${input.paymentType === "khata" ? " · on khata" : " · cash"}`,
    });
    log.info("invoice_created", { number, total, paymentType: input.paymentType });
    return { ok: true, id, number, total, remaining };
  } catch (e) {
    log.error("invoice_create_failed", e);
    return { ok: false, error: e instanceof Error ? e.message : "Failed" };
  }
}

/**
 * Void (return) a sale: put the stock back, reverse any khata the customer owed
 * on it, and mark the invoice voided so it drops out of all income totals and
 * the Incomes list. The public receipt still resolves (with a "Voided" banner).
 * Idempotent — an already-voided sale can't be voided again.
 */
export async function voidInvoice(invoiceId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const SHOP_ID = (await assertManager()).shopId;
    const [inv] = await db
      .select({
        id: invoices.id,
        number: invoices.number,
        total: invoices.total,
        customerId: invoices.customerId,
        remaining: invoices.remaining,
        voidedAt: invoices.voidedAt,
      })
      .from(invoices)
      .where(and(eq(invoices.id, invoiceId), eq(invoices.shopId, SHOP_ID)));
    if (!inv) return { ok: false, error: "Sale not found" };
    if (inv.voidedAt) return { ok: false, error: "This sale is already voided" };

    // Put stock back for every physical product on the sale.
    const items = await db
      .select({ productId: invoiceItems.productId, quantity: invoiceItems.quantity })
      .from(invoiceItems)
      .where(eq(invoiceItems.invoiceId, invoiceId));
    for (const it of items) {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${it.quantity}` })
        .where(
          sql`${products.id} = ${it.productId} AND ${products.isService} = false AND ${products.shopId} = ${SHOP_ID}`,
        );
    }

    // Reverse the khata this sale added to the customer's balance (never below 0).
    const remaining = Number(inv.remaining) || 0;
    if (remaining > 0 && inv.customerId) {
      await db
        .update(customers)
        .set({ khataBalance: sql`GREATEST(0, ${customers.khataBalance} - ${remaining})` })
        .where(and(eq(customers.id, inv.customerId), eq(customers.shopId, SHOP_ID)));
    }

    await db
      .update(invoices)
      .set({ voidedAt: new Date() })
      .where(and(eq(invoices.id, invoiceId), eq(invoices.shopId, SHOP_ID)));

    revalidatePath("/incomes");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/products");
    revalidatePath("/vehicles");
    await recordAudit("sale.void", { entity: inv.number, detail: `${pkr(Number(inv.total))} reversed` });
    log.info("invoice_voided", { shopId: SHOP_ID, invoiceId });
    return { ok: true };
  } catch (e) {
    log.error("invoice_void_failed", e);
    return { ok: false, error: e instanceof Error ? e.message : "Failed to void sale" };
  }
}

/** Look up an already-recorded invoice by its idempotency key. */
async function existingInvoice(
  shopId: string,
  clientRef: string,
): Promise<NewInvoiceResult | null> {
  const [inv] = await db
    .select({
      id: invoices.id,
      number: invoices.number,
      total: invoices.total,
      remaining: invoices.remaining,
    })
    .from(invoices)
    .where(and(eq(invoices.shopId, shopId), eq(invoices.clientRef, clientRef)));
  return inv
    ? { ok: true, id: inv.id, number: inv.number, total: inv.total, remaining: inv.remaining }
    : null;
}

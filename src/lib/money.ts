/*
  Pure money/khata logic — no DB, no server-only, so it can be shared by the
  POS client, the server actions, the read queries, and (later) a mobile API,
  and unit-tested on its own. Keep all invoice arithmetic here so every surface
  agrees.
*/

export type InvoiceLineInput = { price: number; quantity: number };

export type InvoiceMathInput = {
  items: InvoiceLineInput[];
  discount: number;
  paymentType: "cash" | "khata";
  amountReceived: number;
  /** Sales-tax / GST percent applied on (subtotal − discount). Default 0. */
  taxPercent?: number;
};

export type InvoiceMath = {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  received: number;
  remaining: number;
};

/** The canonical invoice calculation used at the till and on the server. */
export function computeInvoice(input: InvoiceMathInput): InvoiceMath {
  const subtotal = input.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = Math.max(0, input.discount || 0);
  const base = Math.max(0, subtotal - discount);
  // Tax on the discounted base, rounded to the nearest rupee (PKR has no paisa
  // in practice). Default 0 means nothing changes for shops that don't charge it.
  const taxPercent = Math.max(0, input.taxPercent || 0);
  const tax = Math.round((base * taxPercent) / 100);
  const total = base + tax;
  // Cash is paid in full; khata can be part-paid, never more than the total.
  const received =
    input.paymentType === "khata"
      ? Math.max(0, Math.min(input.amountReceived || 0, total))
      : total;
  const remaining = Math.max(0, total - received);
  return { subtotal, discount, tax, total, received, remaining };
}

/**
 * Is an invoice paid? Cash (or anything with nothing remaining) is always paid.
 * A khata sale counts as paid once the customer's live balance is cleared.
 * A walk-in khata (no customer, customerKhata = null) stays unpaid.
 */
export function isInvoicePaid(args: {
  paymentType: string;
  remaining: number;
  customerKhata: number | null;
}): boolean {
  if (args.paymentType !== "khata" || args.remaining <= 0) return true;
  return args.customerKhata != null && args.customerKhata <= 0.0001;
}

/**
 * Cash actually collected from sales = total sales minus what is still owed.
 * Reconciles the stat cards and counts khata repaid after the sale.
 */
export function collectedFromSales(totalSales: number, outstanding: number): number {
  return Math.max(0, totalSales - outstanding);
}

/** Normalise a Pakistani mobile number to wa.me form (country code 92, no +). */
export function waNumber(raw: string): string {
  const d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("92")) return d;
  if (d.startsWith("0")) return "92" + d.slice(1);
  if (d.length === 10) return "92" + d;
  return d;
}

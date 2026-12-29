import { describe, it, expect } from "vitest";
import {
  computeInvoice,
  isInvoicePaid,
  collectedFromSales,
  waNumber,
} from "./money";

describe("computeInvoice", () => {
  const items = [
    { price: 1500, quantity: 2 }, // 3000
    { price: 800, quantity: 1 }, //  800
  ];

  it("cash sale is received in full with nothing remaining", () => {
    const r = computeInvoice({ items, discount: 0, paymentType: "cash", amountReceived: 0 });
    expect(r.subtotal).toBe(3800);
    expect(r.total).toBe(3800);
    expect(r.received).toBe(3800);
    expect(r.remaining).toBe(0);
  });

  it("applies a discount and never goes below zero", () => {
    const r = computeInvoice({ items, discount: 5000, paymentType: "cash", amountReceived: 0 });
    expect(r.total).toBe(0);
    expect(r.remaining).toBe(0);
  });

  it("khata part-payment leaves the balance as remaining", () => {
    const r = computeInvoice({ items, discount: 800, paymentType: "khata", amountReceived: 1000 });
    expect(r.total).toBe(3000);
    expect(r.received).toBe(1000);
    expect(r.remaining).toBe(2000);
  });

  it("khata received is capped at the total (no negative change)", () => {
    const r = computeInvoice({ items, discount: 0, paymentType: "khata", amountReceived: 99999 });
    expect(r.received).toBe(3800);
    expect(r.remaining).toBe(0);
  });

  it("the parts always reconcile: total === received + remaining", () => {
    for (const pay of ["cash", "khata"] as const) {
      for (const recv of [0, 500, 3800, 100000]) {
        const r = computeInvoice({ items, discount: 300, paymentType: pay, amountReceived: recv });
        expect(r.received + r.remaining).toBe(r.total);
      }
    }
  });

  it("no tax by default", () => {
    const r = computeInvoice({ items, discount: 0, paymentType: "cash", amountReceived: 0 });
    expect(r.tax).toBe(0);
    expect(r.total).toBe(3800);
  });

  it("applies tax on the discounted base and adds it to the total", () => {
    // base = 3800 - 800 = 3000; tax @ 17% = 510; total = 3510
    const r = computeInvoice({ items, discount: 800, paymentType: "cash", amountReceived: 0, taxPercent: 17 });
    expect(r.tax).toBe(510);
    expect(r.total).toBe(3510);
    expect(r.received).toBe(3510); // cash pays the tax-inclusive total
  });

  it("tax rounds to the nearest rupee and still reconciles", () => {
    // base 3800; 5% = 190 exactly, but test a rounding case: 3% of 3800 = 114
    const r = computeInvoice({ items, discount: 0, paymentType: "khata", amountReceived: 1000, taxPercent: 3 });
    expect(r.tax).toBe(114);
    expect(r.total).toBe(3914);
    expect(r.received + r.remaining).toBe(r.total);
  });
});

describe("isInvoicePaid", () => {
  it("cash is always paid", () => {
    expect(isInvoicePaid({ paymentType: "cash", remaining: 0, customerKhata: null })).toBe(true);
  });
  it("khata fully paid at sale is paid", () => {
    expect(isInvoicePaid({ paymentType: "khata", remaining: 0, customerKhata: 500 })).toBe(true);
  });
  it("khata is paid once the customer's balance is cleared", () => {
    expect(isInvoicePaid({ paymentType: "khata", remaining: 1600, customerKhata: 0 })).toBe(true);
  });
  it("khata with the customer still owing is unpaid", () => {
    expect(isInvoicePaid({ paymentType: "khata", remaining: 1600, customerKhata: 1600 })).toBe(false);
  });
  it("walk-in khata (no customer) stays unpaid", () => {
    expect(isInvoicePaid({ paymentType: "khata", remaining: 1600, customerKhata: null })).toBe(false);
  });
});

describe("collectedFromSales", () => {
  it("collected = total when nothing is outstanding", () => {
    expect(collectedFromSales(38000, 0)).toBe(38000);
  });
  it("collected drops by the outstanding amount", () => {
    expect(collectedFromSales(38000, 2000)).toBe(36000);
  });
  it("never goes negative", () => {
    expect(collectedFromSales(1000, 5000)).toBe(0);
  });
});

describe("waNumber", () => {
  it("keeps a 92-prefixed number", () => {
    expect(waNumber("923001234567")).toBe("923001234567");
  });
  it("converts a local 03xx number", () => {
    expect(waNumber("0300 1234567")).toBe("923001234567");
  });
  it("prefixes a bare 10-digit number", () => {
    expect(waNumber("3001234567")).toBe("923001234567");
  });
  it("strips punctuation", () => {
    expect(waNumber("+92 (300) 123-4567")).toBe("923001234567");
  });
  it("empty stays empty", () => {
    expect(waNumber("")).toBe("");
  });
});

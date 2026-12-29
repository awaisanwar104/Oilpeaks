"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  X,
  Car,
  UserPlus,
  Wallet,
  NotebookPen,
  MessageCircle,
  Printer,
  Check,
  CloudOff,
  Droplet,
  Filter as FilterIcon,
  Wrench,
  SprayCan,
  Package,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input } from "@/components/ui/field";
import { cn, pkr, num } from "@/lib/utils";
import {
  type CatalogItem,
  type PosCustomer,
} from "@/lib/pos-data";
import { createInvoice, createPosCustomer } from "@/app/(app)/pos/actions";
import { hapticTap, hapticSuccess } from "@/lib/haptics";
import { useOnline } from "@/lib/use-online";
import { addPending } from "@/lib/offline-sales";

type Line = { item: CatalogItem; qty: number };

// Icons for known kinds; any other (user-defined) kind falls back to Package.
const kindIcon: Record<string, React.ElementType> = {
  oil: Droplet,
  "engine-oil": Droplet,
  filter: FilterIcon,
  "oil-filter": FilterIcon,
  "air-filter": FilterIcon,
  service: Wrench,
  wash: SprayCan,
  "car-wash": SprayCan,
  accessory: Package,
};
function iconFor(kind: string): React.ElementType {
  return kindIcon[kind] ?? Package;
}
function labelFor(kind: string): string {
  return kind
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

// Turn a local Pakistani number into WhatsApp's international format (no +).
function waNumber(raw: string): string {
  let d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("92")) return d;
  if (d.startsWith("0")) return "92" + d.slice(1);
  if (d.length === 10) return "92" + d; // e.g. 3001234567
  return d;
}

export function PosTerminal({
  catalog,
  customers,
  shopName,
  shopPhone,
  taxPercent = 0,
}: {
  catalog: CatalogItem[];
  customers: PosCustomer[];
  shopName: string;
  shopPhone: string;
  taxPercent?: number;
}) {
  const [custList, setCustList] = useState<PosCustomer[]>(customers);
  useEffect(() => setCustList(customers), [customers]);
  const [customer, setCustomer] = useState<PosCustomer | null>(null);
  const [custQuery, setCustQuery] = useState("");
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [cat, setCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Line[]>([]);
  // Mobile: the cart lives in a bottom sheet instead of a side column.
  const [cartOpen, setCartOpen] = useState(false);
  // Transient "just added" marker so the tapped product + its cart line flash.
  const [flash, setFlash] = useState<{ id: string; key: number } | null>(null);
  const flashSeq = useRef(0);
  function pingFlash(id: string) {
    flashSeq.current += 1;
    setFlash({ id, key: flashSeq.current });
  }
  const [discount, setDiscount] = useState(0);
  const [payment, setPayment] = useState<"cash" | "khata">("cash");
  const [received, setReceived] = useState<number | "">("");
  const [done, setDone] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);
  const online = useOnline();
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [offlineTotal, setOfflineTotal] = useState(0);
  const [waPhone, setWaPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const saleRef = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function receiptUrl(invoiceId: string): string {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/receipt/${invoiceId}`;
  }

  // Build the invoice text that gets pre-filled into WhatsApp.
  function invoiceMessage(number: string): string {
    const lines = cart
      .map((l) => `• ${l.item.name}${l.qty > 1 ? ` x${l.qty}` : ""} — ${pkr(l.item.price * l.qty)}`)
      .join("\n");
    const parts = [
      `*${shopName}*`,
      `Invoice ${number}`,
      new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      customer ? `Customer: ${customer.name}` : "",
      "",
      lines,
      "",
      `Subtotal: ${pkr(subtotal)}`,
      discount > 0 ? `Discount: -${pkr(discount)}` : "",
      tax > 0 ? `Tax/GST (${num(taxPercent)}%): ${pkr(tax)}` : "",
      `*Total: ${pkr(total)}*`,
      payment === "khata" ? `Received: ${pkr(recNum)}` : "",
      payment === "khata" && remaining > 0 ? `Balance (Khata): ${pkr(remaining)}` : "",
      "",
      "Thank you for your business!",
      doneId ? `View receipt: ${receiptUrl(doneId)}` : "",
      shopPhone ? `${shopName} · ${shopPhone}` : shopName,
      "",
      "Powered by Oilpeaks",
    ].filter((l) => l !== "");
    return parts.join("\n");
  }

  function sendWhatsApp(number: string) {
    const num = waNumber(waPhone);
    const text = encodeURIComponent(invoiceMessage(number));
    const url = num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, "_blank");
  }

  const items = useMemo(() => {
    return catalog.filter((i) => cat === "all" || i.kind === cat).filter((i) =>
      i.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [catalog, cat, search]);

  // Tabs built from the kinds actually present in the catalog, so user-defined
  // categories (battery, tyre, …) get their own tab instead of being hidden.
  const tabs = useMemo(() => {
    const seen = new Set<string>();
    const list: { key: string; label: string }[] = [{ key: "all", label: "All" }];
    for (const i of catalog) {
      if (i.kind && !seen.has(i.kind)) {
        seen.add(i.kind);
        list.push({ key: i.kind, label: labelFor(i.kind) });
      }
    }
    return list;
  }, [catalog]);

  const custMatches = useMemo(() => {
    const q = custQuery.trim().toLowerCase();
    if (!q) return [];
    return custList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.plate.toLowerCase().includes(q) ||
        c.mobile.replace(/-/g, "").includes(q.replace(/-/g, "")),
    ).slice(0, 6);
  }, [custList, custQuery]);

  const subtotal = cart.reduce((s, l) => s + l.item.price * l.qty, 0);
  const taxBase = Math.max(0, subtotal - discount);
  const tax = Math.round((taxBase * Math.max(0, taxPercent)) / 100);
  const itemCount = cart.reduce((s, l) => s + l.qty, 0);
  const total = taxBase + tax;
  const recNum = received === "" ? total : Number(received);
  const remaining = payment === "khata" ? Math.max(0, total - recNum) : 0;

  // Max sellable units: unlimited for services, otherwise the stock on hand.
  function maxQty(item: CatalogItem) {
    return item.isService ? Infinity : Math.max(0, item.stock ?? 0);
  }

  function add(item: CatalogItem) {
    const max = maxQty(item);
    if (max <= 0) {
      setError(`${item.name} is out of stock.`);
      return;
    }
    const existing = cart.find((l) => l.item.id === item.id);
    if (existing && existing.qty >= max) {
      setError(`Only ${max} of ${item.name} in stock.`);
      return;
    }
    setError(null);
    pingFlash(item.id);
    hapticTap();
    setCart((c) => {
      const i = c.findIndex((l) => l.item.id === item.id);
      if (i === -1) return [...c, { item, qty: 1 }];
      const next = [...c];
      if (next[i].qty >= max) {
        setError(`Only ${max} of ${item.name} in stock.`);
        return next;
      }
      next[i] = { ...next[i], qty: Math.min(next[i].qty + 1, max) };
      return next;
    });
  }
  function setQty(id: string, delta: number) {
    setCart((c) =>
      c
        .map((l) => {
          if (l.item.id !== id) return l;
          const max = maxQty(l.item);
          if (delta > 0 && l.qty >= max) {
            setError(`Only ${max} of ${l.item.name} in stock.`);
            return l;
          }
          return { ...l, qty: Math.min(l.qty + delta, max) };
        })
        .filter((l) => l.qty > 0),
    );
  }
  function remove(id: string) {
    setCart((c) => c.filter((l) => l.item.id !== id));
  }
  function reset() {
    setCart([]);
    setDiscount(0);
    setPayment("cash");
    setReceived("");
    setCustomer(null);
    setCustQuery("");
    setDone(null);
    setDoneId(null);
    setOfflineSaved(false);
    saleRef.current = null;
    if (online) router.refresh();
  }
  async function complete() {
    // Khata (credit) must be tied to a customer so it lands in their balance.
    if (payment === "khata" && remaining > 0 && !customer) {
      setError("Select or add a customer for a Khata (credit) sale.");
      setAddingCustomer(true);
      return;
    }
    // Stable idempotency key for this sale attempt: a double-tap or retry after
    // a dropped response reuses it, so the server returns the same invoice
    // instead of billing twice. Reset once the sale is safely recorded.
    if (!saleRef.current) saleRef.current = crypto.randomUUID();

    const payload = {
      customerId: customer?.id ?? null,
      customerName: customer?.name ?? null,
      items: cart.map((l) => ({
        productId: l.item.id,
        name: l.item.name,
        price: l.item.price,
        quantity: l.qty,
      })),
      discount,
      paymentType: payment,
      amountReceived: recNum,
    };

    // Queue the sale on this device and confirm immediately; OfflineSync uploads
    // it (with its clientRef, so no double-billing) once the connection returns.
    const queueOffline = () => {
      addPending({ clientRef: saleRef.current!, createdAt: Date.now(), ...payload, total });
      saleRef.current = null;
      hapticSuccess();
      setCartOpen(false);
      setOfflineTotal(total);
      setOfflineSaved(true);
    };

    // Khata (credit) needs the server (it writes to the customer's balance), so
    // it can't be billed offline.
    if (!online) {
      if (payment === "khata") {
        setError("Khata (credit) sales need a connection. Switch to Cash to bill while offline.");
        return;
      }
      queueOffline();
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await createInvoice({ ...payload, clientRef: saleRef.current });
      setSaving(false);
      if (res.ok && res.number) {
        saleRef.current = null;
        hapticSuccess();
        setCartOpen(false);
        setWaPhone(customer?.mobile ?? "");
        setDoneId(res.id ?? null);
        setDone(res.number);
      } else setError(res.error ?? "Could not save invoice");
    } catch {
      // Connection dropped mid-request. Cash sales are queued so nothing is lost
      // (the same clientRef makes a later retry idempotent); khata must wait.
      setSaving(false);
      if (payment === "khata") {
        setError("Connection lost. Khata sales need a connection — try again once you're back online.");
        return;
      }
      queueOffline();
    }
  }

  // The invoice/cart body — rendered in the desktop side column AND the mobile
  // bottom sheet, so both stay in sync.
  const renderCart = () => (
    <>
      <div className="flex items-center justify-between border-b border-[var(--color-line)] px-5 py-4">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Invoice
          {itemCount > 0 && (
            <span
              key={flash?.key ?? 0}
              className="pop-bump grid min-w-5 place-items-center rounded-full bg-[var(--color-brand-600)] px-1.5 text-[11px] font-semibold text-white tnum"
            >
              {itemCount}
            </span>
          )}
        </h3>
        {cart.length > 0 && (
          <button
            onClick={() => setCart([])}
            className="text-xs font-medium text-[var(--color-ink-faint)] hover:text-[var(--color-danger)]"
          >
            Clear items
          </button>
        )}
      </div>

      {/* items */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
        {cart.length === 0 ? (
          <div className="grid place-items-center py-12 text-center">
            <NotebookPen className="size-7 text-[var(--color-ink-faint)]" />
            <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
              Tap products &amp; services to add them
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {cart.map((l) => {
              const isFlash = flash?.id === l.item.id;
              return (
              <li
                key={l.item.id + (isFlash ? `:${flash!.key}` : "")}
                className={cn(
                  "-mx-1 flex items-center gap-3 rounded-lg px-1 py-0.5",
                  isFlash && "pos-added",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-[var(--color-ink)]">
                    {l.item.name}
                  </div>
                  <div className="text-xs tnum text-[var(--color-ink-faint)]">
                    {pkr(l.item.price)} each
                  </div>
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-[var(--color-line)] p-0.5">
                  <button
                    onClick={() => setQty(l.item.id, -1)}
                    className="grid size-7 place-items-center rounded-md text-[var(--color-ink-soft)] hover:bg-[#f1f3f6] active:scale-90"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-6 text-center text-[13px] font-semibold tnum">
                    {l.qty}
                  </span>
                  <button
                    onClick={() => setQty(l.item.id, 1)}
                    className="grid size-7 place-items-center rounded-md text-[var(--color-ink-soft)] hover:bg-[#f1f3f6] active:scale-90"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
                <div className="w-20 text-right text-[13px] font-semibold tnum text-[var(--color-ink)]">
                  {num(l.item.price * l.qty)}
                </div>
                <button
                  onClick={() => remove(l.item.id)}
                  className="grid size-7 place-items-center rounded-md text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] active:scale-90"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* totals + payment */}
      <div className="border-t border-[var(--color-line)] px-5 py-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--color-ink-soft)]">Subtotal</span>
          <span className="font-medium tnum text-[var(--color-ink)]">
            {pkr(subtotal)}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-[var(--color-ink-soft)]">Discount</span>
          <div className="flex items-center gap-1">
            <span className="text-xs text-[var(--color-ink-faint)]">PKR</span>
            <input
              type="number"
              min={0}
              value={discount || ""}
              onChange={(e) => setDiscount(Number(e.target.value) || 0)}
              placeholder="0"
              className="h-9 w-20 rounded-lg border border-[var(--color-line)] bg-[#fafbfc] px-2 text-right text-sm tnum outline-none focus:border-[var(--color-brand-300)] focus:bg-white"
            />
          </div>
        </div>
        {taxPercent > 0 && (
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-[var(--color-ink-soft)]">
              Tax / GST ({num(taxPercent)}%)
            </span>
            <span className="font-medium tnum text-[var(--color-ink)]">
              {pkr(tax)}
            </span>
          </div>
        )}
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-[var(--color-line)] pt-3">
          <span className="text-sm font-semibold text-[var(--color-ink)]">
            Total
          </span>
          <span className="text-xl font-semibold tnum text-[var(--color-ink)]">
            {pkr(total)}
          </span>
        </div>

        {/* payment toggle */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => setPayment("cash")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors active:scale-[0.98]",
              payment === "cash"
                ? "border-[var(--color-brand-300)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)]"
                : "border-[var(--color-line)] text-[var(--color-ink-soft)] hover:bg-[#fafbfc]",
            )}
          >
            <Wallet className="size-4" /> Cash
          </button>
          <button
            onClick={() => setPayment("khata")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors active:scale-[0.98]",
              payment === "khata"
                ? "border-[var(--color-warning)]/40 bg-[var(--color-warning-soft)] text-[var(--color-warning)]"
                : "border-[var(--color-line)] text-[var(--color-ink-soft)] hover:bg-[#fafbfc]",
            )}
          >
            <NotebookPen className="size-4" /> Khata
          </button>
        </div>

        {payment === "khata" && (
          <div className="mt-3 space-y-2 rounded-xl bg-[var(--color-warning-soft)]/60 p-3">
            {customer ? (
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--color-ink-soft)]">Khata account</span>
                <span className="font-medium text-[var(--color-ink)]">{customer.name}</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-white/70 px-2.5 py-2 text-xs">
                <span className="text-[var(--color-danger)]">Pick a customer for this credit</span>
                <button
                  onClick={() => {
                    if (!online) {
                      setError("New customers can't be added offline. Pick an existing customer or bill as walk-in.");
                      return;
                    }
                    setError(null);
                    setAddingCustomer(true);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]"
                >
                  <UserPlus className="size-3.5" /> Add / select
                </button>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--color-ink-soft)]">Received now</span>
              <div className="flex items-center gap-1">
                <span className="text-xs text-[var(--color-ink-faint)]">
                  PKR
                </span>
                <input
                  type="number"
                  min={0}
                  value={received}
                  onChange={(e) =>
                    setReceived(
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                  placeholder="0"
                  className="h-9 w-24 rounded-lg border border-[var(--color-line)] bg-white px-2 text-right text-sm tnum outline-none focus:border-[var(--color-brand-300)]"
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--color-ink-soft)]">
                Goes to Khata
              </span>
              <span className="font-semibold tnum text-[var(--color-warning)]">
                {pkr(remaining)}
              </span>
            </div>
          </div>
        )}

        <Button
          onClick={complete}
          disabled={cart.length === 0 || saving}
          className="mt-4 w-full"
        >
          <Check className="size-4" />
          {saving ? "Saving…" : "Complete sale"}
        </Button>
        {error && (
          <p className="mt-2 text-center text-xs text-[var(--color-danger)]">
            {error}
          </p>
        )}
      </div>
    </>
  );

  return (
    <div className="grid grid-cols-1 gap-5 pb-20 lg:grid-cols-3 lg:pb-0">
      {!online && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--color-warning)]/30 bg-[var(--color-warning-soft)] px-4 py-3 text-[13px] text-[var(--color-warning)] lg:col-span-3">
          <CloudOff className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong className="font-semibold">You’re working offline.</strong>{" "}
            Cash sales are saved on this device and sync automatically when you’re
            back online — keep the app open until then. (Khata sales need a
            connection.)
          </span>
        </div>
      )}

      {/* LEFT: customer + catalog */}
      <div className="space-y-5 lg:col-span-2">
        {/* Customer & vehicle */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
              Customer &amp; Vehicle
            </h3>
            {customer && (
              <button
                onClick={() => {
                  setCustomer(null);
                  setCustQuery("");
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
              >
                <X className="size-3.5" /> Clear
              </button>
            )}
          </div>

          {customer ? (
            <div className="flex items-center gap-3 rounded-xl border border-[var(--color-brand-100)] bg-[var(--color-brand-50)]/60 p-3.5">
              <span className="grid size-11 place-items-center rounded-full bg-[var(--color-brand-100)] text-sm font-semibold text-[var(--color-brand-700)]">
                {customer.name
                  .split(" ")
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[var(--color-ink)]">
                  {customer.name}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--color-ink-faint)]">
                  <span className="inline-flex items-center gap-1 tnum">
                    <Car className="size-3.5" /> {customer.plate}
                  </span>
                  <span>· {customer.vehicle}</span>
                  <span className="tnum">· {customer.mobile}</span>
                </div>
              </div>
              {customer.khataBalance > 0 && (
                <span className="rounded-md bg-[var(--color-warning-soft)] px-2 py-1 text-xs font-semibold tnum text-[var(--color-warning)]">
                  Khata {pkr(customer.khataBalance)}
                </span>
              )}
            </div>
          ) : (
            <div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
                <input
                value={custQuery}
                onChange={(e) => setCustQuery(e.target.value)}
                placeholder="Search by plate, mobile or name — or leave blank for walk-in"
                className="h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafbfc] pl-9 pr-3 text-sm outline-none focus:border-[var(--color-brand-300)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-100)]"
              />
              {custMatches.length > 0 && (
                <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-[var(--color-line)] bg-white shadow-lg">
                  {custMatches.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setCustomer(c);
                        setCustQuery("");
                      }}
                      className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[#fafbfc]"
                    >
                      <Car className="size-4 text-[var(--color-brand-600)]" />
                      <span className="text-sm font-medium tnum text-[var(--color-ink)]">
                        {c.plate}
                      </span>
                      <span className="text-sm text-[var(--color-ink-soft)]">
                        {c.name}
                      </span>
                      <span className="ml-auto text-xs tnum text-[var(--color-ink-faint)]">
                        {c.vehicle}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {custQuery && custMatches.length === 0 ? (
                  <span className="text-xs text-[var(--color-ink-faint)]">
                    No customer found for “{custQuery}”.
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-faint)]">
                    <UserPlus className="size-3.5" /> No selection = walk-in customer
                  </span>
                )}
                <button
                  onClick={() => {
                    if (!online) {
                      setError("New customers can't be added offline. Pick an existing customer or bill as walk-in.");
                      return;
                    }
                    setError(null);
                    setAddingCustomer(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]"
                >
                  <UserPlus className="size-4" /> Add new customer
                </button>
              </div>
            </div>
          )}
        </Card>

        {/* Catalog */}
        <Card className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {tabs.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCat(c.key)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    cat === c.key
                      ? "bg-[var(--color-brand-600)] text-white"
                      : "bg-[#f1f3f6] text-[var(--color-ink-soft)] hover:bg-[#e9ecf1]",
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find item…"
                className="h-9 w-full rounded-lg border border-[var(--color-line)] bg-[#fafbfc] pl-9 pr-3 text-sm outline-none focus:border-[var(--color-brand-300)] focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((item) => {
              const Icon = iconFor(item.kind);
              const out = !item.isService && (item.stock ?? 0) <= 0;
              return (
                <button
                  key={item.id}
                  onClick={() => add(item)}
                  disabled={out}
                  className={cn(
                    "group flex flex-col rounded-xl border border-[var(--color-line)] bg-white p-3.5 text-left transition-all",
                    out
                      ? "cursor-not-allowed opacity-55"
                      : "hover:border-[var(--color-brand-300)] hover:shadow-sm active:scale-[0.98]",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-8 place-items-center rounded-lg bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
                      <Icon className="size-4" />
                    </span>
                    {out ? (
                      <span className="rounded-md bg-[var(--color-danger-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-danger)]">
                        Out
                      </span>
                    ) : (
                      <span className="grid size-6 place-items-center rounded-md bg-[#f1f3f6] text-[var(--color-ink-soft)] transition-colors group-hover:bg-[var(--color-brand-600)] group-hover:text-white">
                        <Plus className="size-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-tight text-[var(--color-ink)]">
                    {item.name}
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-1.5 text-xs text-[var(--color-ink-faint)]">
                    <span>{item.pack ?? (item.isService ? "Service" : "Each")}</span>
                    {!item.isService && (
                      <span className={cn("tnum", out ? "text-[var(--color-danger)]" : "")}>
                        {item.stock ?? 0} in stock
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-semibold tnum text-[var(--color-ink)]">
                    {pkr(item.price)}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* RIGHT: cart — desktop side column */}
      <div className="hidden lg:block lg:sticky lg:top-6 lg:self-start">
        <Card className="flex flex-col lg:max-h-[calc(100dvh-7rem)]">{renderCart()}</Card>
      </div>

      {/* Mobile: sticky cart bar pinned above the tab bar (lg:hidden) */}
      <div
        className="fixed inset-x-0 z-40 px-3 lg:hidden"
        style={{ bottom: "calc(var(--bottom-nav-h) + env(safe-area-inset-bottom))" }}
      >
        <button
          onClick={() => setCartOpen(true)}
          className="flex w-full items-center gap-3 rounded-2xl bg-[var(--color-brand-600)] px-4 py-3 text-left text-white shadow-lg active:scale-[0.99]"
        >
          <span
            key={flash?.key ?? 0}
            className="pop-bump grid size-7 shrink-0 place-items-center rounded-full bg-white/20 text-[12px] font-bold tnum"
          >
            {itemCount}
          </span>
          <span className="flex-1 text-[13px] font-medium">
            {cart.length === 0 ? "Cart is empty — tap products" : "View cart & checkout"}
          </span>
          <span className="text-[15px] font-semibold tnum">{pkr(total)}</span>
        </button>
      </div>

      {/* Mobile cart bottom sheet */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="backdrop-in absolute inset-0 bg-black/40"
            onClick={() => setCartOpen(false)}
          />
          <div className="sheet-up absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)]">
            <div className="pt-3">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-[var(--color-line-strong)]" />
            </div>
            <button
              onClick={() => setCartOpen(false)}
              className="absolute right-3 top-2.5 grid size-8 place-items-center rounded-full text-[var(--color-ink-faint)] hover:bg-[#f1f3f6]"
            >
              <X className="size-4" />
            </button>
            {renderCart()}
          </div>
        </div>
      )}

      {/* success overlay */}
      {done && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <Card className="w-full max-w-sm p-6 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--color-positive-soft)] text-[var(--color-positive)]">
              <Check className="size-7" strokeWidth={2.5} />
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--color-ink)]">
              Invoice {done} created
            </h3>
            <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
              {pkr(total)}
              {payment === "khata" && remaining > 0
                ? ` · ${pkr(remaining)} added to Khata`
                : ""}
            </p>

            {/* Send the invoice on WhatsApp */}
            <div className="mt-4 rounded-xl border border-[var(--color-line)] bg-[#fafbfc] p-3 text-left">
              <label className="text-xs font-medium text-[var(--color-ink-soft)]">
                Send invoice on WhatsApp
              </label>
              <input
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                placeholder="03xx-xxxxxxx"
                className="mt-1.5 h-10 w-full rounded-lg border border-[var(--color-line)] bg-white px-3 text-sm tnum outline-none focus:border-[var(--color-brand-300)]"
              />
              <Button
                className="mt-2 w-full"
                onClick={() => done && sendWhatsApp(done)}
              >
                <MessageCircle className="size-4" /> Open WhatsApp &amp; send
              </Button>
              <p className="mt-1.5 text-[11px] text-[var(--color-ink-faint)]">
                WhatsApp opens with the invoice and a link to the branded receipt.
              </p>
            </div>

            {doneId && (
              <a
                href={`/receipt/${doneId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-line)] bg-white py-2.5 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[#fafbfc]"
              >
                <Printer className="size-4" /> View / print branded receipt
              </a>
            )}

            <div className="mt-4 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setDone(null)}
              >
                Keep editing
              </Button>
              <Button className="flex-1" onClick={reset}>
                New invoice
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* offline sale saved */}
      {offlineSaved && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <Card className="w-full max-w-sm p-6 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--color-warning-soft)] text-[var(--color-warning)]">
              <CloudOff className="size-7" strokeWidth={2.5} />
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--color-ink)]">
              Sale saved offline
            </h3>
            <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
              {pkr(offlineTotal)} · it will sync and get its invoice number when
              you’re back online.
            </p>
            <p className="mt-3 rounded-lg bg-[#fafbfc] px-3 py-2 text-[12px] text-[var(--color-ink-faint)]">
              Keep the app open until the connection returns. The branded receipt
              and WhatsApp send become available after it syncs.
            </p>
            <div className="mt-4 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setOfflineSaved(false)}
              >
                Dismiss
              </Button>
              <Button className="flex-1" onClick={reset}>
                New sale
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Add customer */}
      <AddCustomerModal
        open={addingCustomer}
        onClose={() => setAddingCustomer(false)}
        onCreate={async (input) => {
          const r = await createPosCustomer(input);
          if (r.ok) {
            setCustList((prev) => [r.customer, ...prev]);
            setCustomer(r.customer);
            setCustQuery("");
            setAddingCustomer(false);
            setError(null);
            return null;
          }
          return r.error;
        }}
      />
    </div>
  );
}

function AddCustomerModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    mobile: string | null;
    plate: string | null;
    make: string | null;
    model: string | null;
    openingKhata: number;
  }) => Promise<string | null>;
}) {
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add customer"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="pos-add-customer" disabled={saving}>
            {saving ? "Saving…" : "Add & select"}
          </Button>
        </>
      }
    >
      <form
        id="pos-add-customer"
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const name = String(fd.get("name") || "").trim();
          if (!name) { setErr("Customer name is required"); return; }
          setSaving(true);
          setErr(null);
          const msg = await onCreate({
            name,
            mobile: String(fd.get("mobile") || "") || null,
            plate: String(fd.get("plate") || "") || null,
            make: String(fd.get("make") || "") || null,
            model: String(fd.get("model") || "") || null,
            openingKhata: Number(fd.get("openingKhata") || 0),
          });
          setSaving(false);
          if (msg) setErr(msg);
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name">
            <Input name="name" required autoFocus placeholder="Customer name" />
          </Field>
          <Field label="Mobile">
            <Input name="mobile" placeholder="03xx-xxxxxxx" />
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Plate (optional)">
            <Input name="plate" placeholder="LEA-1234" />
          </Field>
          <Field label="Make">
            <Input name="make" placeholder="Toyota" />
          </Field>
          <Field label="Model">
            <Input name="model" placeholder="Corolla" />
          </Field>
        </div>
        <Field label="Opening Khata (PKR, optional)">
          <Input name="openingKhata" type="number" min={0} step="1" placeholder="0" />
        </Field>
        <p className="text-xs text-[var(--color-ink-faint)]">
          Khata credit from this sale is added to this customer and shows in the Khata &amp; Vehicles page.
        </p>
        {err && <p className="text-xs font-medium text-[var(--color-danger)]">{err}</p>}
      </form>
    </Modal>
  );
}

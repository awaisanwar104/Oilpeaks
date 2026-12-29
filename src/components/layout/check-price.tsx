"use client";

import * as React from "react";
import { Tag, Search, Plus, Minus, Trash2, X, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { pkr } from "@/lib/utils";
import { lookupCatalog, type PriceItem } from "@/app/(app)/lookup-actions";

type Line = { id: string; name: string; pack: string | null; price: number; qty: number };

/** Header "Check Price" — a quick estimate builder. Search the catalogue by
 *  name, pack or category, add items, tweak quantities, and read a running
 *  total. It's an estimate only: it never touches stock or creates an invoice.
 *  The catalogue loads once, lazily, on first open and is searched client-side. */
export function CheckPrice() {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [items, setItems] = React.useState<PriceItem[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [lines, setLines] = React.useState<Line[]>([]);

  async function openLookup() {
    setOpen(true);
    if (items === null && !loading) {
      setLoading(true);
      try {
        setItems(await lookupCatalog());
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    }
  }

  // Search results (only while typing). Hide items already on the estimate.
  const results = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return (items ?? [])
      .filter((p) =>
        [p.name, p.pack, p.category].filter(Boolean).some((v) => String(v).toLowerCase().includes(needle)),
      )
      .slice(0, 8);
  }, [items, q]);

  function addItem(p: PriceItem) {
    setLines((prev) => {
      const found = prev.find((l) => l.id === p.id);
      if (found) return prev.map((l) => (l.id === p.id ? { ...l, qty: l.qty + 1 } : l));
      return [...prev, { id: p.id, name: p.name, pack: p.pack, price: p.price, qty: 1 }];
    });
    setQ("");
  }
  function setQty(id: string, qty: number) {
    if (qty <= 0) return setLines((prev) => prev.filter((l) => l.id !== id));
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, qty } : l)));
  }
  function removeLine(id: string) {
    setLines((prev) => prev.filter((l) => l.id !== id));
  }

  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);

  return (
    <>
      <Button variant="secondary" size="md" className="hidden sm:inline-flex" onClick={openLookup}>
        <Tag className="size-4" />
        Check Price
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Check price"
        className="sm:max-w-2xl"
        footer={
          <div className="flex w-full items-center justify-between">
            <span className="text-[13px] text-[var(--color-ink-soft)]">
              {count} item{count === 1 ? "" : "s"}
            </span>
            <div className="flex items-center gap-4">
              <span className="text-[15px] font-semibold text-[var(--color-ink)]">
                Total: <span className="text-[var(--color-brand-600)]">{pkr(total)}</span>
              </span>
              <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        }
      >
        {/* Search (pinned so it stays reachable as the estimate grows) */}
        <div className="sticky top-0 z-20 -mx-5 -mt-4 bg-[var(--color-surface)] px-5 pb-2 pt-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, pack or category…"
            className="h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafbfc] pl-9 pr-9 text-sm outline-none focus:border-[var(--color-brand-300)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-100)]"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-[var(--color-ink-faint)] hover:bg-[#f1f3f6]"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}

          {/* Results dropdown */}
          {q.trim() && (
            <div className="absolute z-10 mt-1.5 max-h-72 w-full overflow-y-auto rounded-xl border border-[var(--color-line)] bg-white shadow-lg">
              {loading ? (
                <p className="px-4 py-6 text-center text-sm text-[var(--color-ink-soft)]">Loading…</p>
              ) : results.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-[var(--color-ink-soft)]">
                  No product matches &ldquo;{q.trim()}&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--color-line)]">
                  {results.map((p) => (
                    <li key={p.id}>
                      <button
                        onClick={() => addItem(p)}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#fafbfc]"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-[var(--color-ink)]">
                            {p.name}
                          </span>
                          <span className="text-[11px] text-[var(--color-ink-faint)]">
                            {p.pack ? `${p.pack} · ` : ""}
                            {p.isService ? "Service" : p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-semibold tnum text-[var(--color-ink)]">{pkr(p.price)}</span>
                          <span className="grid size-6 place-items-center rounded-md bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
                            <Plus className="size-3.5" />
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        </div>

        {/* Estimate table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--color-line)]">
          <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b border-[var(--color-line)] bg-[#fafbfc] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-faint)]">
            <span>Product</span>
            <span className="text-center">Qty</span>
            <span className="text-right">Price</span>
            <span className="w-16 text-right">Subtotal</span>
          </div>

          {lines.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <ShoppingBag className="size-6 text-[var(--color-ink-faint)]" />
              <p className="text-sm text-[var(--color-ink-soft)]">
                Search and add products above to build an estimate.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {lines.map((l) => (
                <li
                  key={l.id}
                  className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      onClick={() => removeLine(l.id)}
                      className="grid size-6 shrink-0 place-items-center rounded-md text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                      aria-label={`Remove ${l.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-[var(--color-ink)]">{l.name}</span>
                      {l.pack && <span className="text-[11px] text-[var(--color-ink-faint)]">{l.pack}</span>}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setQty(l.id, l.qty - 1)}
                      className="grid size-7 place-items-center rounded-md border border-[var(--color-line)] text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                      aria-label="Decrease"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <input
                      value={l.qty}
                      onChange={(e) => {
                        const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
                        setQty(l.id, Number.isNaN(n) ? 0 : n);
                      }}
                      inputMode="numeric"
                      className="h-7 w-10 rounded-md border border-[var(--color-line)] bg-white text-center text-[13px] tnum outline-none focus:border-[var(--color-brand-300)]"
                    />
                    <button
                      onClick={() => setQty(l.id, l.qty + 1)}
                      className="grid size-7 place-items-center rounded-md border border-[var(--color-line)] text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                      aria-label="Increase"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  <span className="text-right text-[13px] tnum text-[var(--color-ink-soft)]">{pkr(l.price)}</span>
                  <span className="w-16 text-right text-[13px] font-semibold tnum text-[var(--color-ink)]">
                    {pkr(l.price * l.qty)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </>
  );
}

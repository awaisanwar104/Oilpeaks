"use client";

import * as React from "react";
import { Tag, Search, Package, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { pkr } from "@/lib/utils";
import { lookupCatalog, type PriceItem } from "@/app/(app)/lookup-actions";

/** Header "Check Price" quick lookup: type a product, see its price and stock
 *  without leaving the current page. Catalog is loaded once, lazily, on first
 *  open and then filtered on the client. */
export function CheckPrice() {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [items, setItems] = React.useState<PriceItem[] | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function openLookup() {
    setOpen(true);
    setQ("");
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

  const filtered = React.useMemo(() => {
    const list = items ?? [];
    const needle = q.trim().toLowerCase();
    const base = needle
      ? list.filter((p) =>
          [p.name, p.pack].filter(Boolean).some((v) => String(v).toLowerCase().includes(needle)),
        )
      : list;
    return base.slice(0, 50);
  }, [items, q]);

  return (
    <>
      <Button variant="secondary" size="md" className="hidden sm:inline-flex" onClick={openLookup}>
        <Tag className="size-4" />
        Check Price
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Check price">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Type a product name…"
            className="h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafbfc] pl-9 pr-3 text-sm outline-none focus:border-[var(--color-brand-300)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-100)]"
          />
        </div>

        <div className="mt-3 max-h-[50vh] overflow-y-auto">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-12 rounded-lg" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--color-ink-soft)]">
              {(items?.length ?? 0) === 0
                ? "No products yet — add them on the Products page."
                : q.trim()
                  ? `No product matches “${q.trim()}”.`
                  : "Start typing to find a product."}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {filtered.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
                      {p.isService ? <Wrench className="size-4" /> : <Package className="size-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-[var(--color-ink)]">{p.name}</div>
                      <div className="text-[11px] text-[var(--color-ink-faint)]">
                        {p.pack ? `${p.pack} · ` : ""}
                        {p.isService ? "Service" : p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tnum text-[var(--color-ink)]">{pkr(p.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import { RefreshCw, ShoppingCart, PackageCheck, Plus, Trash2, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input } from "@/components/ui/field";
import { createSupplier } from "@/app/(app)/suppliers/actions";

export type LowStockRow = {
  id: string;
  name: string;
  pack: string | null;
  stock: number;
  minStock: number;
};

export type POSupplier = { id: string; name: string; mobile: string | null };
export type POProduct = { id: string; name: string; pack: string | null; stock: number; isService: boolean };

// Normalise a local Pakistani number to WhatsApp's international form.
function waNumber(raw: string): string {
  let d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("92")) return d;
  if (d.startsWith("0")) return "92" + d.slice(1);
  if (d.length === 10) return "92" + d;
  return d;
}

type POLine = { key: string; name: string; qty: number };

export function LowStockWatch({
  items,
  suppliers,
  products,
  shopName,
}: {
  items: LowStockRow[];
  suppliers: POSupplier[];
  products: POProduct[];
  shopName: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Low Stock Watch
        </h3>
        {items.length > 0 ? (
          <Badge tone="danger">{items.length} items</Badge>
        ) : (
          <Badge tone="positive">All good</Badge>
        )}
      </div>

      {items.length === 0 ? (
        <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-10 text-center">
          <PackageCheck className="size-7 text-[var(--color-positive)]" />
          <p className="text-sm text-[var(--color-ink-soft)]">
            Every product is above its minimum
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)]">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium text-[var(--color-ink)]">
                  {item.name}
                </div>
                <div className="text-xs text-[var(--color-ink-faint)]">
                  {item.pack ? `${item.pack} · ` : ""}Min {item.minStock}
                </div>
              </div>
              <span className="shrink-0 rounded-md bg-[var(--color-danger-soft)] px-2 py-1 text-xs font-semibold tnum text-[var(--color-danger)]">
                {item.stock} left
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 px-5 py-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-faint)]">
          <RefreshCw className="size-3.5" />
          Auto-updated on invoice
        </span>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-600)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-700)]"
        >
          <ShoppingCart className="size-3.5" /> Create PO
        </button>
      </div>

      {open && (
        <POModal
          lowStock={items}
          suppliers={suppliers}
          products={products}
          shopName={shopName}
          onClose={() => setOpen(false)}
        />
      )}
    </Card>
  );
}

function POModal({
  lowStock,
  suppliers,
  products,
  shopName,
  onClose,
}: {
  lowStock: LowStockRow[];
  suppliers: POSupplier[];
  products: POProduct[];
  shopName: string;
  onClose: () => void;
}) {
  // Supplier selection: an existing id, or "new".
  const [supplierId, setSupplierId] = useState<string>(suppliers[0]?.id ?? "new");
  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");

  // Pre-fill order lines with the low-stock items (shortfall to minimum).
  const [lines, setLines] = useState<POLine[]>(() =>
    lowStock.slice(0, 10).map((it, i) => ({
      key: `l${i}`,
      name: it.name,
      qty: Math.max(1, it.minStock - it.stock),
    })),
  );
  const [addPick, setAddPick] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isNew = supplierId === "new";
  const stockables = useMemo(() => products.filter((p) => !p.isService), [products]);

  function setQty(key: string, qty: number) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, qty: Math.max(1, qty) } : l)));
  }
  function removeLine(key: string) {
    setLines((ls) => ls.filter((l) => l.key !== key));
  }
  function addFromPick() {
    if (!addPick) return;
    const p = stockables.find((x) => x.id === addPick);
    const name = p?.name ?? addPick;
    setLines((ls) => [...ls, { key: `l${Date.now()}`, name, qty: 1 }]);
    setAddPick("");
  }

  function buildMessage(supplierName: string): string {
    const body = lines
      .filter((l) => l.name.trim())
      .map((l) => `• ${l.name} — ${l.qty}`)
      .join("\n");
    return [
      `*${shopName} — Purchase Order*`,
      new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      supplierName ? `Supplier: ${supplierName}` : "",
      "",
      "Please supply:",
      body,
      note ? `\nNote: ${note}` : "",
      "",
      `— ${shopName}`,
    ]
      .filter((l) => l !== "")
      .join("\n");
  }

  function openWhatsApp(mobile: string | null, supplierName: string) {
    const num = waNumber(mobile ?? "");
    const text = encodeURIComponent(buildMessage(supplierName));
    const url = num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, "_blank");
  }

  async function send() {
    if (lines.filter((l) => l.name.trim()).length === 0) {
      setError("Add at least one item to order.");
      return;
    }
    setError(null);

    if (isNew) {
      const name = newName.trim();
      if (!name) {
        setError("Enter the supplier's name.");
        return;
      }
      setSaving(true);
      const r = await createSupplier({ name, mobile: newMobile || null });
      setSaving(false);
      if (!r.ok) {
        setError(r.error ?? "Could not save supplier");
        return;
      }
      openWhatsApp(r.supplier.mobile, r.supplier.name);
      onClose();
      return;
    }

    const sup = suppliers.find((s) => s.id === supplierId);
    if (!sup) {
      setError("Choose a supplier.");
      return;
    }
    openWhatsApp(sup.mobile, sup.name);
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Create purchase order"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={send} disabled={saving}>
            <Send className="size-3.5" /> {saving ? "Saving…" : "Send on WhatsApp"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {/* Supplier */}
        <Field label="Supplier">
          <select
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="h-10 w-full rounded-lg border border-[var(--color-line)] bg-white px-3 text-sm outline-none focus:border-[var(--color-brand-300)]"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.mobile ? ` (${s.mobile})` : ""}
              </option>
            ))}
            <option value="new">＋ Add new supplier…</option>
          </select>
        </Field>
        {isNew && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Supplier name">
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Supplier name" autoFocus />
            </Field>
            <Field label="WhatsApp number">
              <Input value={newMobile} onChange={(e) => setNewMobile(e.target.value)} placeholder="03xx-xxxxxxx" />
            </Field>
          </div>
        )}

        {/* Order lines */}
        <div>
          <div className="mb-1 text-[13px] font-medium text-[var(--color-ink-soft)]">Items to order</div>
          <div className="space-y-2">
            {lines.length === 0 && (
              <p className="text-xs text-[var(--color-ink-faint)]">No items yet — add one below.</p>
            )}
            {lines.map((l) => (
              <div key={l.key} className="flex items-center gap-2">
                <input
                  value={l.name}
                  onChange={(e) =>
                    setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, name: e.target.value } : x)))
                  }
                  className="h-9 flex-1 rounded-lg border border-[var(--color-line)] bg-white px-3 text-sm outline-none focus:border-[var(--color-brand-300)]"
                />
                <input
                  type="number"
                  min={1}
                  value={l.qty}
                  onChange={(e) => setQty(l.key, Number(e.target.value))}
                  className="h-9 w-16 rounded-lg border border-[var(--color-line)] bg-white px-2 text-center text-sm tnum outline-none focus:border-[var(--color-brand-300)]"
                />
                <button
                  onClick={() => removeLine(l.key)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
          {/* Add item */}
          <div className="mt-2 flex items-center gap-2">
            <select
              value={addPick}
              onChange={(e) => setAddPick(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-[var(--color-line)] bg-white px-2 text-sm outline-none focus:border-[var(--color-brand-300)]"
            >
              <option value="">Add a product…</option>
              {stockables.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.pack ? ` (${p.pack})` : ""}
                </option>
              ))}
            </select>
            <Button type="button" variant="secondary" size="sm" onClick={addFromPick} disabled={!addPick}>
              <Plus className="size-3.5" /> Add
            </Button>
          </div>
        </div>

        <Field label="Note (optional)">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Delivery time, payment terms…" />
        </Field>

        <p className="text-[11px] text-[var(--color-ink-faint)]">
          WhatsApp opens with the order pre-filled for the supplier — just tap send.
        </p>
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </div>
    </Modal>
  );
}

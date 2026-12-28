"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Plus, Trash2, Package } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { pkr, num } from "@/lib/utils";
import { createPurchase, getPurchaseDetail, voidPurchase, type PurchaseDetailItem } from "@/app/(app)/purchases/actions";

export type ProductOpt = { id: string; name: string; cost: number };
export type SupplierOpt = { id: string; name: string };
export type PurchaseRow = {
  id: string;
  reference: string | null;
  total: number;
  amountPaid: number;
  remaining: number;
  note: string | null;
  createdAt: string; // ISO
  voidedAt: string | null; // ISO when voided/returned
  supplierName: string | null;
  itemCount: number;
};

type Line = { key: string; productId: string; name: string; qty: string; cost: string };

const newLine = (): Line => ({
  key: Math.random().toString(36).slice(2),
  productId: "",
  name: "",
  qty: "1",
  cost: "",
});

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
}

export function PurchasesManager({
  purchases,
  products,
  suppliers,
}: {
  purchases: PurchaseRow[];
  products: ProductOpt[];
  suppliers: SupplierOpt[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [supplierId, setSupplierId] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [lines, setLines] = useState<Line[]>([newLine()]);

  // Detail view: which purchase is open + its loaded line items.
  const [detail, setDetail] = useState<PurchaseRow | null>(null);
  const [detailItems, setDetailItems] = useState<PurchaseDetailItem[] | null>(null);

  function openDetail(p: PurchaseRow) {
    setError(null);
    setDetail(p);
    setDetailItems(null);
    getPurchaseDetail(p.id).then((res) => setDetailItems(res.ok ? res.items : []));
  }

  const total = useMemo(
    () =>
      lines.reduce((s, l) => {
        const q = Math.floor(Number(l.qty) || 0);
        const c = Number(l.cost) || 0;
        return s + (q > 0 ? q * c : 0);
      }, 0),
    [lines],
  );

  function reset() {
    setSupplierId("");
    setReference("");
    setNote("");
    setAmountPaid("");
    setLines([newLine()]);
    setError(null);
  }

  function setLine(key: string, patch: Partial<Line>) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function pickProduct(key: string, productId: string) {
    const p = products.find((x) => x.id === productId);
    setLine(key, {
      productId,
      name: p ? p.name : "",
      cost: p && p.cost ? String(p.cost) : "",
    });
  }

  function save() {
    setError(null);
    const items = lines
      .map((l) => ({
        productId: l.productId || null,
        name: l.name.trim(),
        qty: Math.floor(Number(l.qty) || 0),
        cost: Number(l.cost) || 0,
      }))
      .filter((i) => i.name && i.qty > 0);
    if (items.length === 0) {
      setError("Add at least one item with a name and quantity.");
      return;
    }
    start(async () => {
      const res = await createPurchase({
        supplierId: supplierId || null,
        reference: reference || null,
        note: note || null,
        amountPaid: Number(amountPaid) || 0,
        items,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setAdding(false);
      reset();
      router.refresh();
    });
  }

  const paidNow = Math.min(Math.max(0, Number(amountPaid) || 0), total);
  const owing = Math.max(0, total - paidNow);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col gap-3 px-5 pt-4 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
              <ShoppingCart className="size-4 text-[var(--color-brand-600)]" />
              Purchases & stock-in
            </h2>
            <p className="text-[13px] text-[var(--color-ink-soft)]">
              Record goods received from suppliers — stock goes up, and unpaid bills become supplier udhaar.
            </p>
          </div>
          <Button onClick={() => { reset(); setAdding(true); }} className="shrink-0">
            <Plus className="size-4" />
            New purchase
          </Button>
        </div>
      </Card>

      {purchases.length === 0 ? (
        <Card className="px-5 py-12 text-center">
          <Package className="mx-auto size-8 text-[var(--color-ink-faint)]" />
          <p className="mt-2 text-sm text-[var(--color-ink-soft)]">No purchases yet.</p>
          <p className="text-[13px] text-[var(--color-ink-faint)]">
            Record your first stock-in to start tracking supplier payables.
          </p>
        </Card>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 sm:hidden">
            {purchases.map((p) => (
              <Card
                key={p.id}
                onClick={() => openDetail(p)}
                role="button"
                className={`cursor-pointer p-4 transition-colors hover:bg-[#fafbfc] ${p.voidedAt ? "opacity-60" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`text-sm font-semibold text-[var(--color-ink)] ${p.voidedAt ? "line-through" : ""}`}>
                      {p.supplierName || "No supplier"}
                    </p>
                    <p className="text-[12px] text-[var(--color-ink-faint)]">
                      {fmtDate(p.createdAt)} · {num(p.itemCount)} item{p.itemCount === 1 ? "" : "s"}
                      {p.reference ? ` · #${p.reference}` : ""}
                    </p>
                  </div>
                  <StatusBadge remaining={p.remaining} voided={Boolean(p.voidedAt)} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <Stat label="Total" value={pkr(p.total)} />
                  <Stat label="Paid" value={pkr(p.amountPaid)} />
                  <Stat label="Owing" value={pkr(p.remaining)} danger={p.remaining > 0} />
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop table */}
          <Card className="hidden overflow-hidden sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-left text-[12px] text-[var(--color-ink-soft)]">
                  <th className="px-5 py-2.5 font-medium">Date</th>
                  <th className="px-5 py-2.5 font-medium">Supplier</th>
                  <th className="px-5 py-2.5 font-medium">Ref</th>
                  <th className="px-5 py-2.5 text-center font-medium">Items</th>
                  <th className="px-5 py-2.5 text-right font-medium">Total</th>
                  <th className="px-5 py-2.5 text-right font-medium">Paid</th>
                  <th className="px-5 py-2.5 text-right font-medium">Owing</th>
                  <th className="px-5 py-2.5 text-center font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => openDetail(p)}
                    className={`cursor-pointer border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc] ${p.voidedAt ? "opacity-60" : ""}`}
                  >
                    <td className="px-5 py-3 text-[var(--color-ink-soft)]">{fmtDate(p.createdAt)}</td>
                    <td className={`px-5 py-3 font-medium text-[var(--color-ink)] ${p.voidedAt ? "line-through" : ""}`}>{p.supplierName || "—"}</td>
                    <td className="px-5 py-3 text-[var(--color-ink-faint)]">{p.reference || "—"}</td>
                    <td className="px-5 py-3 text-center text-[var(--color-ink-soft)]">{num(p.itemCount)}</td>
                    <td className="px-5 py-3 text-right text-[var(--color-ink)]">{pkr(p.total)}</td>
                    <td className="px-5 py-3 text-right text-[var(--color-ink-soft)]">{pkr(p.amountPaid)}</td>
                    <td className={`px-5 py-3 text-right ${p.remaining > 0 && !p.voidedAt ? "text-[var(--color-danger)]" : "text-[var(--color-ink-soft)]"}`}>
                      {pkr(p.remaining)}
                    </td>
                    <td className="px-5 py-3 text-center"><StatusBadge remaining={p.remaining} voided={Boolean(p.voidedAt)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="New purchase"
        className="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdding(false)} disabled={pending}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending ? "Saving…" : `Save · ${pkr(total)}`}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2 text-[13px] text-[var(--color-danger)]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Supplier">
              <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                <option value="">— None (cash) —</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Bill / ref no.">
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Optional" />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--color-ink-soft)]">Items</span>
              <button
                type="button"
                onClick={() => setLines((ls) => [...ls, newLine()])}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]"
              >
                <Plus className="size-3.5" /> Add item
              </button>
            </div>

            {lines.map((l) => (
              <div key={l.key} className="rounded-xl border border-[var(--color-line)] p-2.5 space-y-2">
                <div className="flex gap-2">
                  <Select
                    className="flex-1"
                    value={l.productId}
                    onChange={(e) => pickProduct(l.key, e.target.value)}
                  >
                    <option value="">Free item (type name)…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </Select>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                      aria-label="Remove item"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
                {!l.productId && (
                  <Input
                    value={l.name}
                    onChange={(e) => setLine(l.key, { name: e.target.value })}
                    placeholder="Item name"
                  />
                )}
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={l.qty}
                    onChange={(e) => setLine(l.key, { qty: e.target.value })}
                    placeholder="Qty"
                    className="w-20"
                  />
                  <Input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={l.cost}
                    onChange={(e) => setLine(l.key, { cost: e.target.value })}
                    placeholder="Cost / unit"
                    className="flex-1"
                  />
                  <div className="grid w-24 shrink-0 place-items-center rounded-lg bg-[#f1f3f6] text-[13px] font-medium text-[var(--color-ink)]">
                    {pkr((Math.floor(Number(l.qty) || 0)) * (Number(l.cost) || 0))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount paid now" hint={owing > 0 ? `${pkr(owing)} will be owed` : "Fully paid"}>
              <Input
                type="number"
                min={0}
                inputMode="decimal"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Total">
              <div className="flex h-[38px] items-center rounded-lg border border-[var(--color-line-strong)] bg-[#f1f3f6] px-3 text-sm font-semibold text-[var(--color-ink)]">
                {pkr(total)}
              </div>
            </Field>
          </div>

          <Field label="Note">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.supplierName || "Purchase"} · ${fmtDate(detail.createdAt)}` : "Purchase"}
        className="max-w-lg"
        footer={
          detail && !detail.voidedAt ? (
            <>
              <Button
                variant="ghost"
                onClick={() => {
                  if (!confirm("Void this purchase? Stock will be removed and any supplier payable reversed.")) return;
                  setError(null);
                  start(async () => {
                    const res = await voidPurchase(detail.id);
                    if (!res.ok) { setError(res.error ?? "Failed"); return; }
                    setDetail(null);
                    router.refresh();
                  });
                }}
                disabled={pending}
                className="mr-auto text-[var(--color-danger)]"
              >
                <Trash2 className="size-4" /> Void purchase
              </Button>
              <Button variant="secondary" onClick={() => setDetail(null)} disabled={pending}>Close</Button>
            </>
          ) : undefined
        }
      >
        {detail && (
          <div className="space-y-4">
            {detail.voidedAt && (
              <div className="rounded-lg border border-[var(--color-line)] bg-[#f3f4f6] px-3 py-2 text-[13px] font-medium text-[var(--color-ink-soft)]">
                This purchase was voided on {fmtDate(detail.voidedAt)} — stock and payables were reversed.
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2 text-[13px] text-[var(--color-danger)]">
                {error}
              </div>
            )}
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
              <span className="text-[var(--color-ink-soft)]">
                Supplier: <span className="font-medium text-[var(--color-ink)]">{detail.supplierName || "—"}</span>
              </span>
              {detail.reference && (
                <span className="text-[var(--color-ink-soft)]">
                  Ref: <span className="font-medium text-[var(--color-ink)]">#{detail.reference}</span>
                </span>
              )}
            </div>

            {detailItems === null ? (
              <p className="py-6 text-center text-[13px] text-[var(--color-ink-faint)]">Loading items…</p>
            ) : detailItems.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[var(--color-ink-faint)]">No items recorded.</p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[var(--color-line)]">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] bg-[#f7f8fa] text-left text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                      <th className="px-3 py-2 font-medium">Item</th>
                      <th className="px-3 py-2 text-center font-medium">Qty</th>
                      <th className="px-3 py-2 text-right font-medium">Cost</th>
                      <th className="px-3 py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailItems.map((it, idx) => (
                      <tr key={idx} className="border-b border-[var(--color-line)] last:border-0">
                        <td className="px-3 py-2 font-medium text-[var(--color-ink)]">{it.name}</td>
                        <td className="px-3 py-2 text-center text-[var(--color-ink-soft)]">{num(it.qty)}</td>
                        <td className="px-3 py-2 text-right text-[var(--color-ink-soft)]">{pkr(it.cost)}</td>
                        <td className="px-3 py-2 text-right font-medium text-[var(--color-ink)]">{pkr(it.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="space-y-1 border-t border-[var(--color-line)] pt-3 text-[13px]">
              <Row label="Total" value={pkr(detail.total)} strong />
              <Row label="Paid" value={pkr(detail.amountPaid)} />
              <Row label="Owing" value={pkr(detail.remaining)} danger={detail.remaining > 0} />
            </div>

            {detail.note && (
              <p className="rounded-lg bg-[#f7f8fa] px-3 py-2 text-[12px] text-[var(--color-ink-soft)]">{detail.note}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function Row({ label, value, strong, danger }: { label: string; value: string; strong?: boolean; danger?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[var(--color-ink-soft)]">{label}</span>
      <span
        className={`tnum ${danger ? "text-[var(--color-danger)]" : "text-[var(--color-ink)]"} ${strong ? "font-semibold" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}

function StatusBadge({ remaining, voided }: { remaining: number; voided?: boolean }) {
  if (voided) {
    return (
      <span className="inline-flex rounded-full bg-[#eceef1] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ink-faint)]">
        Voided
      </span>
    );
  }
  const owing = remaining > 0;
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
        owing
          ? "bg-[var(--color-warning-soft)] text-[var(--color-warning)]"
          : "bg-[var(--color-positive-soft)] text-[var(--color-positive)]"
      }`}
    >
      {owing ? "Owing" : "Paid"}
    </span>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="rounded-lg bg-[#f7f8fa] px-2 py-1.5">
      <p className="text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)]">{label}</p>
      <p className={`text-[13px] font-semibold ${danger ? "text-[var(--color-danger)]" : "text-[var(--color-ink)]"}`}>
        {value}
      </p>
    </div>
  );
}

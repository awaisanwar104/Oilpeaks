"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Truck, Plus, Pencil, Trash2, MessageCircle, Search, Phone, Wallet, History } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input } from "@/components/ui/field";
import { pkr } from "@/lib/utils";
import {
  createSupplier,
  updateSupplier,
  deleteSupplier,
  paySupplier,
  getSupplierLedger,
  type LedgerEntry,
} from "@/app/(app)/suppliers/actions";

export type SupplierRow = {
  id: string;
  name: string;
  mobile: string | null;
  note: string | null;
  payableBalance: number;
};

function waNumber(raw: string): string {
  let d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("92")) return d;
  if (d.startsWith("0")) return "92" + d.slice(1);
  if (d.length === 10) return "92" + d;
  return d;
}

export function SuppliersManager({ suppliers }: { suppliers: SupplierRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<SupplierRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<SupplierRow | null>(null);
  const [ledger, setLedger] = useState<SupplierRow | null>(null);

  const totalPayable = useMemo(
    () => suppliers.reduce((s, x) => s + (x.payableBalance > 0 ? x.payableBalance : 0), 0),
    [suppliers],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) =>
      [s.name, s.mobile, s.note].filter(Boolean).some((v) => v!.toLowerCase().includes(q)),
    );
  }, [query, suppliers]);

  function message(s: SupplierRow) {
    const num = waNumber(s.mobile ?? "");
    if (!num) return;
    window.open(`https://wa.me/${num}`, "_blank");
  }

  function remove(s: SupplierRow) {
    if (!confirm(`Delete supplier "${s.name}"?`)) return;
    start(async () => {
      await deleteSupplier(s.id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {totalPayable > 0 && (
        <Card className="flex items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-[var(--color-warning-soft)] text-[var(--color-warning)]">
              <Wallet className="size-4.5" />
            </span>
            <div>
              <p className="text-[12px] text-[var(--color-ink-soft)]">Total you owe suppliers</p>
              <p className="text-lg font-semibold tracking-tight text-[var(--color-ink)]">{pkr(totalPayable)}</p>
            </div>
          </div>
        </Card>
      )}
      <Card>
        <div className="flex flex-col gap-3 px-5 pt-4 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
              Suppliers
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
              Your parts &amp; oil suppliers — message them or send a purchase order on WhatsApp
            </p>
          </div>
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Add supplier
          </Button>
        </div>

        {suppliers.length > 0 && (
          <div className="border-t border-[var(--color-line)] px-5 py-3">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search supplier…"
                className="h-9 w-full rounded-lg border border-[var(--color-line)] bg-white pl-9 pr-3 text-sm outline-none focus:border-[var(--color-brand-300)]"
              />
            </div>
          </div>
        )}

        {suppliers.length === 0 ? (
          <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-14 text-center">
            <Truck className="size-7 text-[var(--color-ink-faint)]" />
            <p className="text-sm text-[var(--color-ink-soft)]">
              No suppliers yet — add one to send purchase orders on WhatsApp.
            </p>
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus className="size-4" /> Add supplier
            </Button>
          </div>
        ) : (
          <>
          {/* Mobile: stacked cards */}
          <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)] sm:hidden">
            {filtered.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-[var(--color-ink-soft)]">
                No supplier matches “{query}”.
              </p>
            )}
            {filtered.map((s) => (
              <div key={s.id} className="px-5 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--color-ink)]">{s.name}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--color-ink-faint)]">
                      <Phone className="size-3.5" /> {s.mobile || "No number"}
                    </div>
                    {s.note && <div className="mt-0.5 text-xs text-[var(--color-ink-faint)]">{s.note}</div>}
                    {s.payableBalance > 0 && (
                      <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--color-warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-warning)]">
                        <Wallet className="size-3" /> You owe {pkr(s.payableBalance)}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => setEditing(s)}
                      className="grid size-9 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => remove(s)}
                      disabled={pending}
                      className="grid size-9 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] disabled:opacity-40"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 flex gap-2">
                  <button
                    onClick={() => setLedger(s)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] py-2 text-xs font-semibold text-[var(--color-ink)] hover:bg-[#fafbfc]"
                  >
                    <History className="size-3.5" /> Ledger
                  </button>
                  <button
                    onClick={() => message(s)}
                    disabled={!s.mobile}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--color-brand-600)] py-2 text-xs font-semibold text-white hover:bg-[var(--color-brand-700)] disabled:opacity-40"
                  >
                    <MessageCircle className="size-3.5" /> Message
                  </button>
                  {s.payableBalance > 0 && (
                    <button
                      onClick={() => setPaying(s)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] py-2 text-xs font-semibold text-[var(--color-ink)] hover:bg-[#fafbfc]"
                    >
                      <Wallet className="size-3.5" /> Pay
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: table */}
          <div className="hidden overflow-x-auto border-t border-[var(--color-line)] sm:block">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                  <th className="px-5 py-2.5 font-medium">Supplier</th>
                  <th className="px-3 py-2.5 font-medium">WhatsApp / Phone</th>
                  <th className="px-3 py-2.5 font-medium">Note</th>
                  <th className="px-3 py-2.5 text-right font-medium">You owe</th>
                  <th className="px-5 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-[var(--color-ink-soft)]">
                      No supplier matches “{query}”.
                    </td>
                  </tr>
                )}
                {filtered.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                    <td className="px-5 py-3 text-[13px] font-semibold text-[var(--color-ink)]">{s.name}</td>
                    <td className="px-3 py-3 text-[13px] tnum text-[var(--color-ink-soft)]">
                      {s.mobile ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="size-3.5 text-[var(--color-ink-faint)]" /> {s.mobile}
                        </span>
                      ) : (
                        <span className="text-[var(--color-ink-faint)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[13px] text-[var(--color-ink-faint)]">{s.note || "—"}</td>
                    <td className="px-3 py-3 text-right text-[13px] tnum">
                      {s.payableBalance > 0 ? (
                        <span className="font-semibold text-[var(--color-warning)]">{pkr(s.payableBalance)}</span>
                      ) : (
                        <span className="text-[var(--color-ink-faint)]">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {s.payableBalance > 0 && (
                          <button
                            onClick={() => setPaying(s)}
                            title="Record a payment"
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:bg-[#fafbfc]"
                          >
                            <Wallet className="size-3.5" /> Pay
                          </button>
                        )}
                        <button
                          onClick={() => message(s)}
                          disabled={!s.mobile}
                          title="Message on WhatsApp"
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-brand-600)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--color-brand-700)] disabled:opacity-40"
                        >
                          <MessageCircle className="size-3.5" /> Message
                        </button>
                        <button
                          onClick={() => setLedger(s)}
                          title="Ledger — purchases & payments"
                          className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                        >
                          <History className="size-4" />
                        </button>
                        <button
                          onClick={() => setEditing(s)}
                          title="Edit"
                          className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          onClick={() => remove(s)}
                          disabled={pending}
                          title="Delete"
                          className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] disabled:opacity-40"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>

      {(adding || editing) && (
        <SupplierModal
          supplier={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onDone={() => {
            setAdding(false);
            setEditing(null);
            router.refresh();
          }}
        />
      )}

      {paying && (
        <PayModal
          supplier={paying}
          onClose={() => setPaying(null)}
          onDone={() => {
            setPaying(null);
            router.refresh();
          }}
        />
      )}

      {ledger && <LedgerModal supplier={ledger} onClose={() => setLedger(null)} />}
    </div>
  );
}

function LedgerModal({ supplier, onClose }: { supplier: SupplierRow; onClose: () => void }) {
  const [entries, setEntries] = useState<LedgerEntry[] | null>(null);

  useEffect(() => {
    getSupplierLedger(supplier.id).then((res) => setEntries(res.ok ? res.entries : []));
  }, [supplier.id]);

  function fmt(iso: string) {
    return new Date(iso).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
  }

  return (
    <Modal open onClose={onClose} title={`${supplier.name} · ledger`} className="max-w-lg">
      <div className="space-y-3">
        {supplier.payableBalance > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-[var(--color-warning-soft)] px-3 py-2">
            <span className="text-[12px] font-medium text-[var(--color-warning)]">Currently owed</span>
            <span className="text-[13px] font-semibold tnum text-[var(--color-warning)]">{pkr(supplier.payableBalance)}</span>
          </div>
        )}
        {entries === null ? (
          <p className="py-6 text-center text-[13px] text-[var(--color-ink-faint)]">Loading…</p>
        ) : entries.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[var(--color-ink-faint)]">No purchases or payments yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {entries.map((e) => (
              <li key={`${e.kind}-${e.id}`} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className={`text-[13px] font-medium ${e.kind === "purchase" && e.voided ? "text-[var(--color-ink-faint)] line-through" : "text-[var(--color-ink)]"}`}>
                    {e.kind === "purchase"
                      ? `Purchase${e.reference ? ` · #${e.reference}` : ""}${e.voided ? " (voided)" : ""}`
                      : `Payment${e.note ? ` · ${e.note}` : ""}`}
                  </div>
                  <div className="text-[12px] text-[var(--color-ink-faint)]">{fmt(e.createdAt)}</div>
                </div>
                <div className="shrink-0 text-right">
                  {e.kind === "purchase" ? (
                    <>
                      <div className="text-[13px] font-semibold tnum text-[var(--color-ink)]">{pkr(e.amount)}</div>
                      {!e.voided && e.remaining > 0 && (
                        <div className="text-[11px] tnum text-[var(--color-warning)]">{pkr(e.remaining)} owed</div>
                      )}
                    </>
                  ) : (
                    <div className="text-[13px] font-semibold tnum text-[var(--color-positive)]">− {pkr(e.amount)}</div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

function PayModal({
  supplier,
  onClose,
  onDone,
}: {
  supplier: SupplierRow;
  onClose: () => void;
  onDone: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState(String(supplier.payableBalance));
  const [note, setNote] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amt = Number(amount) || 0;
    if (amt <= 0) {
      setError("Enter an amount greater than 0.");
      return;
    }
    setSaving(true);
    const res = await paySupplier({ supplierId: supplier.id, amount: amt, note: note || null });
    if (!res.ok) {
      setError(res.error || "Failed");
      setSaving(false);
      return;
    }
    onDone();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Pay ${supplier.name}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="pay-form" disabled={saving}>
            {saving ? "Saving…" : "Record payment"}
          </Button>
        </>
      }
    >
      <form id="pay-form" onSubmit={submit} className="flex flex-col gap-4">
        {error && (
          <div className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2 text-[13px] text-[var(--color-danger)]">
            {error}
          </div>
        )}
        <div className="rounded-xl bg-[var(--color-warning-soft)] px-3 py-2.5 text-[13px] text-[var(--color-warning)]">
          Outstanding to {supplier.name}: <span className="font-semibold">{pkr(supplier.payableBalance)}</span>
        </div>
        <Field label="Amount paid" hint="Capped at what you owe this supplier">
          <Input
            type="number"
            min={0}
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </Field>
        <Field label="Note">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional (e.g. cash / bank)" />
        </Field>
      </form>
    </Modal>
  );
}

function SupplierModal({
  supplier,
  onClose,
  onDone,
}: {
  supplier: SupplierRow | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEdit = Boolean(supplier);

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? "Edit supplier" : "Add supplier"}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="supplier-form" disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save" : "Add supplier"}
          </Button>
        </>
      }
    >
      <form
        id="supplier-form"
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const name = String(fd.get("name") || "").trim();
          if (!name) { setError("Supplier name is required"); return; }
          setSaving(true);
          setError(null);
          const payload = {
            name,
            mobile: String(fd.get("mobile") || "") || null,
            note: String(fd.get("note") || "") || null,
          };
          const r = supplier
            ? await updateSupplier({ id: supplier.id, ...payload })
            : await createSupplier(payload);
          setSaving(false);
          if (r.ok) onDone();
          else setError(r.error ?? "Failed");
        }}
      >
        <Field label="Supplier name">
          <Input name="name" defaultValue={supplier?.name ?? ""} required autoFocus placeholder="e.g. ABC Oil Traders" />
        </Field>
        <Field label="WhatsApp number">
          <Input name="mobile" defaultValue={supplier?.mobile ?? ""} placeholder="03xx-xxxxxxx" />
        </Field>
        <Field label="Note (optional)">
          <Input name="note" defaultValue={supplier?.note ?? ""} placeholder="What they supply, terms…" />
        </Field>
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </form>
    </Modal>
  );
}

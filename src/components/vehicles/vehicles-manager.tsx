"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, HandCoins, History, Eye, Pencil, Trash2, Car, Search, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input } from "@/components/ui/field";
import { pkr } from "@/lib/utils";
import {
  addCustomerVehicle,
  recordKhataPayment,
  getCustomerInvoices,
  getCustomerPayments,
  getCustomerVehicles,
  updateCustomer,
  deleteCustomer,
  addVehicle,
  updateVehicle,
  deleteVehicle,
  type CustomerInvoice,
  type KhataPaymentRow,
  type VehicleRow,
} from "@/app/(app)/vehicles/actions";

export type KhataRow = {
  id: string;
  name: string;
  mobile: string | null;
  khataBalance: number;
  plate: string | null;
  make: string | null;
  model: string | null;
  lastServiceAt: Date | null;
};

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
}
function fmt(d: Date | null) {
  return d ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
}

export function VehiclesManager({ rows, initialQuery = "" }: { rows: KhataRow[]; initialQuery?: string }) {
  const router = useRouter();
  const [q, setQ] = React.useState(initialQuery);
  const [adding, setAdding] = React.useState(false);
  const [paying, setPaying] = React.useState<KhataRow | null>(null);
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  // Purchase history for one customer.
  const [history, setHistory] = React.useState<KhataRow | null>(null);
  const [historyItems, setHistoryItems] = React.useState<CustomerInvoice[] | null>(null);
  const [historyPayments, setHistoryPayments] = React.useState<KhataPaymentRow[] | null>(null);

  // Edit customer + their vehicles.
  const [editing, setEditing] = React.useState<KhataRow | null>(null);

  // Filter by plate, name, mobile, or make/model — matches the global header
  // search (which routes here with ?q=).
  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) =>
      [r.plate, r.name, r.mobile, r.make, r.model]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle)),
    );
  }, [rows, q]);

  function openHistory(r: KhataRow) {
    setHistory(r);
    setHistoryItems(null);
    setHistoryPayments(null);
    getCustomerInvoices(r.id).then((res) => setHistoryItems(res.ok ? res.invoices : []));
    getCustomerPayments(r.id).then((res) => setHistoryPayments(res.ok ? res.payments : []));
  }

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Vehicles &amp; Khata</h3>
        <div className="flex items-center gap-2">
          <Badge tone="neutral">{q.trim() ? `${filtered.length} / ${rows.length}` : `${rows.length} records`}</Badge>
          <Button size="sm" onClick={() => { setError(null); setAdding(true); }}>
            <Plus className="size-4" /> Add customer
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="px-5 pb-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search plate, name, mobile, or vehicle…"
            className="h-10 w-full rounded-xl border border-[var(--color-line)] bg-[#fafbfc] pl-9 pr-9 text-sm outline-none focus:border-[var(--color-brand-300)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-100)]"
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
        </div>
      </div>

      {/* Mobile: stacked cards */}
      <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)] sm:hidden">
        {filtered.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-[var(--color-ink-soft)]">
            {q.trim() ? `No match for “${q.trim()}”.` : "No customers yet. Tap Add customer to start."}
          </p>
        )}
        {filtered.map((r, i) => (
          <div key={r.id + i} className="px-5 py-3.5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--color-brand-100)] text-xs font-semibold text-[var(--color-brand-700)]">
                {initials(r.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-sm font-semibold text-[var(--color-ink)]">{r.name}</div>
                  {r.khataBalance > 0 ? (
                    <span className="shrink-0 rounded-md bg-[var(--color-warning-soft)] px-2 py-0.5 text-xs font-semibold tnum text-[var(--color-warning)]">
                      {pkr(r.khataBalance)}
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs text-[var(--color-positive)]">Clear</span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-xs text-[var(--color-ink-faint)]">
                  {r.plate ? `${r.plate} · ` : ""}{[r.make, r.model].filter(Boolean).join(" ") || r.mobile || "—"}
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {r.khataBalance > 0 && (
                    <button
                      onClick={() => { setError(null); setPaying(r); }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-brand-600)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--color-brand-700)]"
                    >
                      <HandCoins className="size-3.5" /> Receive
                    </button>
                  )}
                  <button
                    onClick={() => openHistory(r)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                  >
                    <History className="size-3.5" /> History
                  </button>
                  <button
                    onClick={() => { setError(null); setEditing(r); }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                  >
                    <Pencil className="size-3.5" /> Edit
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
              <th className="px-5 py-2.5 font-medium">Customer &amp; Vehicle</th>
              <th className="px-3 py-2.5 font-medium">Plate</th>
              <th className="px-3 py-2.5 font-medium">Last service</th>
              <th className="px-3 py-2.5 text-right font-medium">Khata</th>
              <th className="px-5 py-2.5 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, i) => (
              <tr key={r.id + i} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--color-brand-100)] text-xs font-semibold text-[var(--color-brand-700)]">
                      {initials(r.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--color-ink)]">{r.name}</div>
                      <div className="truncate text-xs text-[var(--color-ink-faint)]">
                        {[r.make, r.model].filter(Boolean).join(" ") || r.mobile || "—"}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-[13px] font-medium tnum text-[var(--color-ink)]">{r.plate ?? "—"}</td>
                <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">{fmt(r.lastServiceAt)}</td>
                <td className="px-3 py-3 text-right">
                  {r.khataBalance > 0 ? (
                    <span className="rounded-md bg-[var(--color-warning-soft)] px-2 py-1 text-xs font-semibold tnum text-[var(--color-warning)]">
                      {pkr(r.khataBalance)}
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--color-positive)]">Clear</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    {r.khataBalance > 0 && (
                      <button
                        onClick={() => { setError(null); setPaying(r); }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-brand-600)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--color-brand-700)]"
                      >
                        <HandCoins className="size-3.5" /> Receive
                      </button>
                    )}
                    <button
                      onClick={() => openHistory(r)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-soft)] hover:bg-[#f1f3f6] hover:text-[var(--color-ink)]"
                    >
                      <History className="size-3.5" /> History
                    </button>
                    <button
                      onClick={() => { setError(null); setEditing(r); }}
                      title="Edit customer & vehicles"
                      className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#f1f3f6] hover:text-[var(--color-ink)]"
                    >
                      <Pencil className="size-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-[var(--color-ink-soft)]">
                  {q.trim() ? (
                    <>No match for &ldquo;{q.trim()}&rdquo;.</>
                  ) : (
                    <>No customers yet. Click <span className="font-medium">Add customer</span> to start.</>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add customer + vehicle */}
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add customer"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setAdding(false)} disabled={pending}>Cancel</Button>
            <Button size="sm" type="submit" form="customer-form" disabled={pending}>
              {pending ? "Saving…" : "Save customer"}
            </Button>
          </>
        }
      >
        <form
          id="customer-form"
          className="flex flex-col gap-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            const fd = new FormData(ev.currentTarget);
            start(async () => {
              const r = await addCustomerVehicle({
                name: String(fd.get("name") || ""),
                mobile: String(fd.get("mobile") || "") || null,
                openingKhata: Number(fd.get("openingKhata") || 0),
                plate: String(fd.get("plate") || "") || null,
                make: String(fd.get("make") || "") || null,
                model: String(fd.get("model") || "") || null,
                oilGrade: String(fd.get("oilGrade") || "") || null,
              });
              if (!r.ok) setError(r.error ?? "Failed");
              else { setAdding(false); router.refresh(); }
            });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name"><Input name="name" required autoFocus placeholder="Ali Khan" /></Field>
            <Field label="Mobile"><Input name="mobile" placeholder="0300-1234567" /></Field>
          </div>
          <Field label="Opening khata balance (PKR)" hint="Leave 0 if they owe nothing yet">
            <Input name="openingKhata" type="number" min={0} step="1" defaultValue={0} />
          </Field>
          <div className="mt-1 border-t border-[var(--color-line)] pt-3 text-xs font-medium text-[var(--color-ink-faint)]">
            Vehicle (optional)
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Plate"><Input name="plate" placeholder="LEA-1234" /></Field>
            <Field label="Oil grade"><Input name="oilGrade" placeholder="5W-30" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Make"><Input name="make" placeholder="Toyota" /></Field>
            <Field label="Model"><Input name="model" placeholder="Corolla" /></Field>
          </div>
          {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        </form>
      </Modal>

      {/* Receive khata payment */}
      <KhataPayment
        key={paying?.id ?? "pay-closed"}
        row={paying}
        pending={pending}
        error={error}
        onClose={() => setPaying(null)}
        onSubmit={(amount) =>
          start(async () => {
            const r = await recordKhataPayment(paying!.id, amount);
            if (!r.ok) setError(r.error ?? "Failed");
            else { setPaying(null); router.refresh(); }
          })
        }
      />

      {/* Customer purchase history */}
      <Modal
        open={Boolean(history)}
        onClose={() => setHistory(null)}
        title={history ? `${history.name} · history` : "History"}
        className="max-w-lg"
      >
        {history && (
          <div className="space-y-4">
            {history.khataBalance > 0 && (
              <div className="flex items-center justify-between rounded-xl bg-[var(--color-warning-soft)] px-3 py-2">
                <span className="text-[12px] font-medium text-[var(--color-warning)]">Current khata owed</span>
                <span className="text-[13px] font-semibold tnum text-[var(--color-warning)]">{pkr(history.khataBalance)}</span>
              </div>
            )}

            <div>
              <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-faint)]">Invoices</h4>
              {historyItems === null ? (
                <p className="py-4 text-center text-[13px] text-[var(--color-ink-faint)]">Loading…</p>
              ) : historyItems.length === 0 ? (
                <p className="py-4 text-center text-[13px] text-[var(--color-ink-faint)]">No invoices yet.</p>
              ) : (
                <ul className="divide-y divide-[var(--color-line)]">
                  {historyItems.map((inv) => (
                    <li key={inv.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold tnum text-[var(--color-ink)]">{inv.number}</div>
                        <div className="text-[12px] text-[var(--color-ink-faint)]">
                          {new Date(inv.createdAt).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" })}
                          {" · "}
                          {inv.paymentType === "khata" ? "Khata" : "Cash"}
                          {inv.remaining > 0 ? ` · ${pkr(inv.remaining)} unpaid` : ""}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[13px] font-semibold tnum text-[var(--color-ink)]">{pkr(inv.total)}</span>
                        <Link
                          href={`/receipt/${inv.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-2 py-1 text-[11px] font-medium text-[var(--color-ink)] hover:bg-[#fafbfc]"
                        >
                          <Eye className="size-3" /> View
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-[var(--color-line)] pt-3">
              <h4 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-faint)]">
                <HandCoins className="size-3.5" /> Khata payments received
              </h4>
              {historyPayments === null ? (
                <p className="py-4 text-center text-[13px] text-[var(--color-ink-faint)]">Loading…</p>
              ) : historyPayments.length === 0 ? (
                <p className="py-4 text-center text-[13px] text-[var(--color-ink-faint)]">No khata payments recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[var(--color-line)]">
                  {historyPayments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="text-[12px] text-[var(--color-ink-soft)]">
                        {new Date(p.createdAt).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" })}
                      </span>
                      <span className="text-[13px] font-semibold tnum text-[var(--color-positive)]">+ {pkr(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      {editing && (
        <CustomerEditor
          row={editing}
          onClose={() => setEditing(null)}
          onDone={() => { setEditing(null); router.refresh(); }}
        />
      )}
    </Card>
  );
}

function CustomerEditor({
  row,
  onClose,
  onDone,
}: {
  row: KhataRow;
  onClose: () => void;
  onDone: () => void;
}) {
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [name, setName] = React.useState(row.name);
  const [mobile, setMobile] = React.useState(row.mobile ?? "");
  const [vehicles, setVehicles] = React.useState<VehicleRow[] | null>(null);
  const [adding, setAdding] = React.useState(false);

  const load = React.useCallback(() => {
    getCustomerVehicles(row.id).then((res) => setVehicles(res.ok ? res.vehicles : []));
  }, [row.id]);
  React.useEffect(() => { load(); }, [load]);

  function saveCustomer() {
    setError(null);
    start(async () => {
      const r = await updateCustomer({ id: row.id, name, mobile: mobile || null });
      if (!r.ok) setError(r.error ?? "Failed");
      else onDone();
    });
  }

  function removeCustomer() {
    if (!confirm(`Delete "${row.name}"? This can't be undone.`)) return;
    setError(null);
    start(async () => {
      const r = await deleteCustomer(row.id);
      if (!r.ok) setError(r.error ?? "Failed");
      else onDone();
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit ${row.name}`}
      className="max-w-lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={removeCustomer} disabled={pending} className="mr-auto text-[var(--color-danger)]">
            <Trash2 className="size-3.5" /> Delete
          </Button>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={pending}>Close</Button>
          <Button size="sm" onClick={saveCustomer} disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2 text-[13px] text-[var(--color-danger)]">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Mobile"><Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="0300-1234567" /></Field>
        </div>

        <div className="border-t border-[var(--color-line)] pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink-soft)]">
              <Car className="size-3.5" /> Vehicles
            </span>
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]"
            >
              <Plus className="size-3.5" /> Add vehicle
            </button>
          </div>

          {adding && (
            <VehicleForm
              pending={pending}
              onCancel={() => setAdding(false)}
              onSubmit={(v) =>
                start(async () => {
                  const r = await addVehicle({ customerId: row.id, ...v });
                  if (!r.ok) setError(r.error ?? "Failed");
                  else { setAdding(false); load(); }
                })
              }
            />
          )}

          {vehicles === null ? (
            <p className="py-3 text-center text-[12px] text-[var(--color-ink-faint)]">Loading…</p>
          ) : vehicles.length === 0 && !adding ? (
            <p className="py-3 text-center text-[12px] text-[var(--color-ink-faint)]">No vehicles yet.</p>
          ) : (
            <div className="space-y-2">
              {vehicles.map((v) => (
                <VehicleForm
                  key={v.id}
                  vehicle={v}
                  pending={pending}
                  onSubmit={(data) =>
                    start(async () => {
                      const r = await updateVehicle({ id: v.id, ...data });
                      if (!r.ok) setError(r.error ?? "Failed");
                      else load();
                    })
                  }
                  onDelete={() =>
                    start(async () => {
                      const r = await deleteVehicle(v.id);
                      if (!r.ok) setError(r.error ?? "Failed");
                      else load();
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function VehicleForm({
  vehicle,
  pending,
  onSubmit,
  onDelete,
  onCancel,
}: {
  vehicle?: VehicleRow;
  pending: boolean;
  onSubmit: (v: { plate: string; make: string | null; model: string | null; oilGrade: string | null; mileage: number | null }) => void;
  onDelete?: () => void;
  onCancel?: () => void;
}) {
  const [plate, setPlate] = React.useState(vehicle?.plate ?? "");
  const [make, setMake] = React.useState(vehicle?.make ?? "");
  const [model, setModel] = React.useState(vehicle?.model ?? "");
  const [oilGrade, setOilGrade] = React.useState(vehicle?.oilGrade ?? "");
  const [mileage, setMileage] = React.useState(vehicle?.mileage ? String(vehicle.mileage) : "");

  return (
    <div className="rounded-xl border border-[var(--color-line)] p-2.5 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Input value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="Plate *" />
        <Input value={oilGrade} onChange={(e) => setOilGrade(e.target.value)} placeholder="Oil grade" />
        <Input value={make} onChange={(e) => setMake(e.target.value)} placeholder="Make" />
        <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Model" />
        <Input value={mileage} onChange={(e) => setMileage(e.target.value)} type="number" min={0} inputMode="numeric" placeholder="Mileage (km)" className="col-span-2" />
      </div>
      <div className="flex items-center justify-end gap-1.5">
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={pending}>Cancel</Button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] disabled:opacity-40"
            title="Delete vehicle"
          >
            <Trash2 className="size-4" />
          </button>
        )}
        <Button
          size="sm"
          variant="secondary"
          disabled={pending || !plate.trim()}
          onClick={() =>
            onSubmit({
              plate: plate.trim(),
              make: make.trim() || null,
              model: model.trim() || null,
              oilGrade: oilGrade.trim() || null,
              mileage: mileage ? Number(mileage) : null,
            })
          }
        >
          {vehicle ? "Save" : "Add"}
        </Button>
      </div>
    </div>
  );
}

function KhataPayment({
  row,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  row: KhataRow | null;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (amount: number) => void;
}) {
  const [amount, setAmount] = React.useState<number>(row?.khataBalance ?? 0);
  return (
    <Modal
      open={row !== null}
      onClose={onClose}
      title={`Receive payment — ${row?.name ?? ""}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button size="sm" disabled={pending} onClick={() => onSubmit(amount)}>
            {pending ? "Saving…" : "Receive payment"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-[13px] text-[var(--color-ink-soft)]">
          Outstanding khata: <span className="font-semibold text-[var(--color-warning)]">{pkr(row?.khataBalance ?? 0)}</span>
        </p>
        <Field label="Amount received (PKR)">
          <Input
            type="number"
            min={1}
            step="1"
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
            autoFocus
          />
        </Field>
        <p className="text-[13px] text-[var(--color-ink-soft)]">
          Remaining after payment:{" "}
          <span className="font-semibold text-[var(--color-ink)]">
            {pkr(Math.max(0, (row?.khataBalance ?? 0) - amount))}
          </span>
        </p>
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </div>
    </Modal>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, HandCoins, History, Eye } from "lucide-react";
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
  type CustomerInvoice,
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

export function VehiclesManager({ rows }: { rows: KhataRow[] }) {
  const router = useRouter();
  const [adding, setAdding] = React.useState(false);
  const [paying, setPaying] = React.useState<KhataRow | null>(null);
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  // Purchase history for one customer.
  const [history, setHistory] = React.useState<KhataRow | null>(null);
  const [historyItems, setHistoryItems] = React.useState<CustomerInvoice[] | null>(null);

  function openHistory(r: KhataRow) {
    setHistory(r);
    setHistoryItems(null);
    getCustomerInvoices(r.id).then((res) => setHistoryItems(res.ok ? res.invoices : []));
  }

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Vehicles &amp; Khata</h3>
        <div className="flex items-center gap-2">
          <Badge tone="neutral">{rows.length} records</Badge>
          <Button size="sm" onClick={() => { setError(null); setAdding(true); }}>
            <Plus className="size-4" /> Add customer
          </Button>
        </div>
      </div>

      {/* Mobile: stacked cards */}
      <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)] sm:hidden">
        {rows.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-[var(--color-ink-soft)]">
            No customers yet. Tap Add customer to start.
          </p>
        )}
        {rows.map((r, i) => (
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
            {rows.map((r, i) => (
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
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-[var(--color-ink-soft)]">
                  No customers yet. Click <span className="font-medium">Add customer</span> to start.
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
          <div className="space-y-3">
            {historyItems === null ? (
              <p className="py-6 text-center text-[13px] text-[var(--color-ink-faint)]">Loading…</p>
            ) : historyItems.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[var(--color-ink-faint)]">
                No invoices yet for this customer.
              </p>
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
        )}
      </Modal>
    </Card>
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

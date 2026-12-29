"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Ban, Play, CreditCard, Wallet, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { pkr } from "@/lib/utils";
import {
  onboardShop,
  setShopStatus,
  setShopSubscription,
  recordShopPayment,
  fetchShopPayments,
  type PaymentRow,
} from "@/app/(admin)/admin/actions";

export type AdminShop = {
  id: string;
  name: string;
  ownerEmail: string | null;
  status: string;
  plan: string;
  subStatus: string;
  subEffective: string;
  subUntil: string | null;
  users: number;
  sales: number;
  lastSaleAt: string | null;
  createdAt: string;
};

const PLANS = ["free", "basic", "pro"];
const PLAN_LABEL: Record<string, string> = { free: "Free", basic: "Basic", pro: "Pro" };
const SUB_LABEL: Record<string, string> = { trial: "Trial", active: "Active", expired: "Expired" };

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function AdminShopsManager({ shops }: { shops: AdminShop[] }) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [adding, setAdding] = React.useState(false);
  const [subFor, setSubFor] = React.useState<AdminShop | null>(null);
  const [payFor, setPayFor] = React.useState<AdminShop | null>(null);
  const [q, setQ] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const filtered = shops.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q.toLowerCase()) ||
      (s.ownerEmail ?? "").toLowerCase().includes(q.toLowerCase()),
  );

  function toggleStatus(s: AdminShop) {
    const next = s.status === "suspended" ? "active" : "suspended";
    if (next === "suspended" && !confirm(`Suspend "${s.name}"? Its staff won't be able to use the app.`)) return;
    setError(null);
    start(async () => {
      const r = await setShopStatus(s.id, next);
      if (!r.ok) setError(r.error);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--color-ink)]">Shops</h1>
          <p className="mt-0.5 text-[13px] text-[var(--color-ink-faint)]">{shops.length} total</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or email"
              className="h-9 w-48 rounded-lg border border-[var(--color-line)] bg-white pl-8 pr-3 text-[13px] outline-none focus:border-[var(--color-brand-300)] sm:w-60"
            />
          </div>
          <Button size="sm" onClick={() => { setError(null); setAdding(true); }}>
            <Plus className="size-4" /> Onboard shop
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2 text-[13px] text-[var(--color-danger)]">
          {error}
        </p>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                <th className="px-4 py-2.5 font-medium">Shop</th>
                <th className="px-3 py-2.5 font-medium">Plan</th>
                <th className="px-3 py-2.5 font-medium">Subscription</th>
                <th className="px-3 py-2.5 text-right font-medium">Users</th>
                <th className="px-3 py-2.5 text-right font-medium">Sales</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[var(--color-ink-faint)]">
                    No shops match.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const expired = s.subEffective === "expired";
                  return (
                    <tr key={s.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#f7f8fa]">
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-[var(--color-ink)]">{s.name}</div>
                        <div className="text-xs text-[var(--color-ink-faint)]">{s.ownerEmail ?? "no owner email"}</div>
                      </td>
                      <td className="px-3 py-2.5 text-[var(--color-ink-soft)]">{PLAN_LABEL[s.plan] ?? s.plan}</td>
                      <td className="px-3 py-2.5">
                        <Badge tone={expired ? "danger" : s.subEffective === "active" ? "positive" : "warning"}>
                          {SUB_LABEL[s.subEffective] ?? s.subEffective}
                        </Badge>
                        <span className="ml-2 text-xs text-[var(--color-ink-faint)]">
                          {s.subUntil ? `till ${fmt(s.subUntil)}` : ""}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-[var(--color-ink-soft)]">{s.users}</td>
                      <td className="px-3 py-2.5 text-right text-[var(--color-ink-soft)]">{s.sales}</td>
                      <td className="px-3 py-2.5">
                        <Badge tone={s.status === "suspended" ? "danger" : "positive"}>
                          {s.status === "suspended" ? "Suspended" : "Active"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => { setError(null); setPayFor(s); }}
                            disabled={pending}
                            title="Payments"
                            className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#eef0f3]"
                          >
                            <Wallet className="size-4" />
                          </button>
                          <button
                            onClick={() => { setError(null); setSubFor(s); }}
                            disabled={pending}
                            title="Edit subscription"
                            className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#eef0f3]"
                          >
                            <CreditCard className="size-4" />
                          </button>
                          <button
                            onClick={() => toggleStatus(s)}
                            disabled={pending}
                            title={s.status === "suspended" ? "Reactivate" : "Suspend"}
                            className={`grid size-8 place-items-center rounded-lg hover:bg-[#eef0f3] ${
                              s.status === "suspended" ? "text-[var(--color-positive)]" : "text-[var(--color-danger)]"
                            }`}
                          >
                            {s.status === "suspended" ? <Play className="size-4" /> : <Ban className="size-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {adding && <OnboardModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); router.refresh(); }} />}
      {subFor && (
        <SubscriptionModal
          shop={subFor}
          onClose={() => setSubFor(null)}
          onDone={() => { setSubFor(null); router.refresh(); }}
        />
      )}
      {payFor && (
        <PaymentsModal shop={payFor} onClose={() => setPayFor(null)} onChange={() => router.refresh()} />
      )}
    </div>
  );
}

const METHODS = ["cash", "bank", "jazzcash", "easypaisa", "other"];
const METHOD_LABEL: Record<string, string> = {
  cash: "Cash",
  bank: "Bank transfer",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  other: "Other",
};

function PaymentsModal({ shop, onClose, onChange }: { shop: AdminShop; onClose: () => void; onChange: () => void }) {
  const [rows, setRows] = React.useState<PaymentRow[] | null>(null);
  const [total, setTotal] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [method, setMethod] = React.useState("cash");

  const load = React.useCallback(() => {
    fetchShopPayments(shop.id).then((r) => {
      if (r.ok) { setRows(r.payments); setTotal(r.total); }
      else { setRows([]); setError(r.error); }
    });
  }, [shop.id]);
  React.useEffect(() => { load(); }, [load]);

  return (
    <Modal
      open
      onClose={onClose}
      title={`Payments · ${shop.name}`}
      className="max-w-lg"
      footer={<Button variant="secondary" size="sm" onClick={onClose}>Close</Button>}
    >
      <div className="flex flex-col gap-4">
        {/* Record a payment */}
        <form
          className="rounded-xl border border-[var(--color-line)] bg-[#fafbfc] p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setSaving(true);
            setError(null);
            const r = await recordShopPayment({
              shopId: shop.id,
              amount: Number(fd.get("amount") || 0),
              method,
              paidAt: String(fd.get("paidAt") || "") || null,
              extendUntil: String(fd.get("extendUntil") || "") || null,
              note: String(fd.get("note") || "") || null,
            });
            setSaving(false);
            if (r.ok) {
              (e.target as HTMLFormElement).reset();
              setMethod("cash");
              load();
              onChange();
            } else setError(r.error);
          }}
        >
          <p className="mb-2 text-[13px] font-semibold text-[var(--color-ink)]">Record a payment</p>
          {error && <p className="mb-2 text-xs font-medium text-[var(--color-danger)]">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Field label="Amount (PKR)"><Input name="amount" type="number" min="1" step="any" required placeholder="0" /></Field>
            <Field label="Method">
              <Select value={method} onChange={(e) => setMethod(e.target.value)}>
                {METHODS.map((m) => (
                  <option key={m} value={m}>{METHOD_LABEL[m]}</option>
                ))}
              </Select>
            </Field>
            <Field label="Paid on"><Input name="paidAt" type="date" /></Field>
            <Field label="Covers until" hint="Activates & extends subscription"><Input name="extendUntil" type="date" /></Field>
          </div>
          <div className="mt-2">
            <Field label="Note (optional)"><Input name="note" placeholder="e.g. monthly plan" /></Field>
          </div>
          <div className="mt-3 flex justify-end">
            <Button size="sm" type="submit" disabled={saving}>{saving ? "Saving…" : "Record payment"}</Button>
          </div>
        </form>

        {/* History */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-[var(--color-ink)]">History</p>
            <p className="text-[12px] text-[var(--color-ink-faint)]">Total paid: {pkr(total)}</p>
          </div>
          {rows === null ? (
            <div className="space-y-2 py-1">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-[var(--color-line)] px-3 py-2.5">
                  <div className="skeleton h-3.5 w-24" />
                  <div className="skeleton h-3 w-16" />
                </div>
              ))}
            </div>
          ) : rows.length === 0 ? (
            <p className="py-4 text-center text-[13px] text-[var(--color-ink-faint)]">No payments yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-line)] rounded-xl border border-[var(--color-line)]">
              {rows.map((p) => (
                <li key={p.id} className="flex items-center justify-between px-3 py-2 text-[13px]">
                  <div>
                    <span className="font-semibold text-[var(--color-ink)]">{pkr(Number(p.amount))}</span>
                    <span className="ml-2 text-xs text-[var(--color-ink-soft)]">{METHOD_LABEL[p.method] ?? p.method}</span>
                    {p.note ? <span className="ml-1 text-xs text-[var(--color-ink-faint)]">· {p.note}</span> : null}
                  </div>
                  <div className="text-right text-xs text-[var(--color-ink-faint)]">
                    {new Date(p.paidAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    {p.periodEnd ? (
                      <span className="block">till {new Date(p.periodEnd).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}

function OnboardModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [plan, setPlan] = React.useState("free");

  return (
    <Modal
      open
      onClose={onClose}
      title="Onboard a new shop"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" type="submit" form="onboard-form" disabled={saving}>
            {saving ? "Creating…" : "Create shop"}
          </Button>
        </>
      }
    >
      <form
        id="onboard-form"
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSaving(true);
          setError(null);
          const r = await onboardShop({
            shopName: String(fd.get("shopName") || ""),
            ownerName: String(fd.get("ownerName") || ""),
            email: String(fd.get("email") || ""),
            password: String(fd.get("password") || ""),
            plan,
          });
          setSaving(false);
          if (r.ok) onDone();
          else setError(r.error);
        }}
      >
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        <Field label="Shop name"><Input name="shopName" required autoFocus placeholder="e.g. Car Geek Auto Spa" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Owner name"><Input name="ownerName" placeholder="Owner's name" /></Field>
          <Field label="Plan">
            <Select value={plan} onChange={(e) => setPlan(e.target.value)}>
              {PLANS.map((p) => (
                <option key={p} value={p}>{PLAN_LABEL[p]}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Owner login email"><Input name="email" type="email" required placeholder="owner@shop.com" /></Field>
        <Field label="Password" hint="At least 6 characters — share it with the owner">
          <Input name="password" type="text" required minLength={6} placeholder="Set a password" />
        </Field>
      </form>
    </Modal>
  );
}

function SubscriptionModal({ shop, onClose, onDone }: { shop: AdminShop; onClose: () => void; onDone: () => void }) {
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [plan, setPlan] = React.useState(shop.plan);
  const [subStatus, setSubStatus] = React.useState(shop.subStatus);
  const [until, setUntil] = React.useState(shop.subUntil ? shop.subUntil.slice(0, 10) : "");

  return (
    <Modal
      open
      onClose={onClose}
      title={`Subscription · ${shop.name}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" type="submit" form="sub-form" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <form
        id="sub-form"
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          setError(null);
          const r = await setShopSubscription({
            shopId: shop.id,
            plan,
            subStatus: subStatus as "trial" | "active" | "expired",
            subUntil: until || null,
          });
          setSaving(false);
          if (r.ok) onDone();
          else setError(r.error);
        }}
      >
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plan">
            <Select value={plan} onChange={(e) => setPlan(e.target.value)}>
              {PLANS.map((p) => (
                <option key={p} value={p}>{PLAN_LABEL[p]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={subStatus} onChange={(e) => setSubStatus(e.target.value)}>
              <option value="trial">Trial</option>
              <option value="active">Active (paid)</option>
              <option value="expired">Expired</option>
            </Select>
          </Field>
        </div>
        <Field label="Valid through" hint="Leave blank for no end date">
          <Input type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

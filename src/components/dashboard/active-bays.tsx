"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Car, Plus, Search, Check, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input } from "@/components/ui/field";
import { assignBay, freeBay } from "@/app/(app)/dashboard/actions";

export type BaySessionRow = {
  bayNo: number;
  label: string;
  note: string | null;
  startedAt: string | Date;
};

export type BayCustomer = {
  id: string;
  name: string;
  mobile: string | null;
  plate: string | null;
};

function elapsed(from: number, now: number): string {
  const mins = Math.max(0, Math.round((now - from) / 60000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  return `${h}h ${mins % 60}m`;
}

export function ActiveBays({
  bayCount,
  sessions,
  customers,
}: {
  bayCount: number;
  sessions: BaySessionRow[];
  customers: BayCustomer[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [assignFor, setAssignFor] = useState<number | null>(null);
  const [nowTs, setNowTs] = useState<number | null>(null);

  useEffect(() => {
    setNowTs(Date.now());
    const t = setInterval(() => setNowTs(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const byBay = useMemo(() => {
    const m = new Map<number, BaySessionRow>();
    for (const s of sessions) m.set(s.bayNo, s);
    return m;
  }, [sessions]);

  const bays = Array.from({ length: Math.max(1, bayCount) }, (_, i) => i + 1);

  function complete(bayNo: number) {
    start(async () => {
      await freeBay(bayNo);
      router.refresh();
    });
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Active Bays
        </h3>
        <span className="text-xs text-[var(--color-ink-faint)]">
          {sessions.length} of {bays.length} busy
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {bays.map((n) => {
          const s = byBay.get(n);
          const busy = Boolean(s);
          return (
            <div
              key={n}
              className={
                busy
                  ? "rounded-xl border border-[var(--color-brand-100)] bg-[var(--color-brand-50)]/60 p-3.5"
                  : "rounded-xl border border-dashed border-[var(--color-line-strong)] bg-[#fafbfc] p-3.5"
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--color-ink-soft)]">
                  Bay {n}
                </span>
                <span
                  className={
                    busy
                      ? "size-2 rounded-full bg-[var(--color-brand-500)]"
                      : "size-2 rounded-full bg-[var(--color-line-strong)]"
                  }
                />
              </div>
              {busy && s ? (
                <>
                  <div className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-ink)]">
                    <Car className="size-4 shrink-0 text-[var(--color-brand-600)]" />
                    <span className="truncate">{s.label}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--color-ink-faint)]">
                    <Clock className="size-3" />
                    {nowTs !== null ? elapsed(new Date(s.startedAt).getTime(), nowTs) : "in service"}
                    {s.note ? ` · ${s.note}` : ""}
                  </div>
                  <button
                    onClick={() => complete(n)}
                    disabled={pending}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line-strong)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-soft)] transition-colors hover:bg-white hover:text-[var(--color-ink)] disabled:opacity-50"
                  >
                    <Check className="size-3.5" /> Complete
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setAssignFor(n)}
                  className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]"
                >
                  <Plus className="size-4" /> Open — assign a car
                </button>
              )}
            </div>
          );
        })}
      </div>

      {assignFor !== null && (
        <AssignModal
          bayNo={assignFor}
          customers={customers}
          onClose={() => setAssignFor(null)}
          onDone={() => {
            setAssignFor(null);
            router.refresh();
          }}
        />
      )}
    </Card>
  );
}

function AssignModal({
  bayNo,
  customers,
  onClose,
  onDone,
}: {
  bayNo: number;
  customers: BayCustomer[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<BayCustomer | null>(null);
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return customers
      .filter((c) =>
        [c.name, c.plate, c.mobile].filter(Boolean).some((v) => v!.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [query, customers]);

  function choose(c: BayCustomer) {
    setPicked(c);
    setLabel(c.plate || c.name);
    setQuery("");
  }

  async function submit() {
    const finalLabel = (picked ? label : label || query).trim();
    if (!finalLabel) {
      setError("Enter a plate or customer name");
      return;
    }
    setSaving(true);
    setError(null);
    const r = await assignBay({
      bayNo,
      customerId: picked?.id ?? null,
      label: finalLabel,
      note: note || null,
    });
    setSaving(false);
    if (r.ok) onDone();
    else setError(r.error ?? "Failed");
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Assign a car to Bay ${bayNo}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : "Put in bay"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {picked ? (
          <div className="flex items-center justify-between rounded-xl border border-[var(--color-line)] bg-[#fafbfc] px-3 py-2">
            <div className="text-sm">
              <div className="font-medium text-[var(--color-ink)]">{picked.name}</div>
              <div className="text-xs text-[var(--color-ink-faint)]">
                {[picked.plate, picked.mobile].filter(Boolean).join(" · ") || "No vehicle"}
              </div>
            </div>
            <button
              onClick={() => { setPicked(null); setLabel(""); }}
              className="text-xs font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]"
            >
              Change
            </button>
          </div>
        ) : (
          <Field label="Find customer (optional)">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, plate or mobile…"
                className="h-10 w-full rounded-lg border border-[var(--color-line)] bg-white pl-9 pr-3 text-sm outline-none focus:border-[var(--color-brand-300)]"
              />
              {matches.length > 0 && (
                <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-[var(--color-line)] bg-white shadow-lg">
                  {matches.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => choose(c)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-[#fafbfc]"
                    >
                      <span className="font-medium text-[var(--color-ink)]">{c.name}</span>
                      <span className="text-xs text-[var(--color-ink-faint)]">
                        {c.plate || c.mobile || ""}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Field>
        )}

        <Field label="Plate / name shown on the bay">
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. LEA-2048 or walk-in name"
          />
        </Field>
        <Field label="Service (optional)">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Oil change, wash"
          />
        </Field>
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </div>
    </Modal>
  );
}

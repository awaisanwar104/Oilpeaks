"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellRing, MessageCircle, CheckCircle2, CalendarClock, Car } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { markServiced, setNextService } from "@/app/(app)/reminders/actions";

export type ReminderRow = {
  vid: string;
  plate: string;
  make: string | null;
  model: string | null;
  oilGrade: string | null;
  mileage: number | null;
  lastServiceAt: string | null; // ISO
  nextServiceAt: string | null; // ISO
  cid: string;
  customer: string;
  mobile: string | null;
};

type Bucket = "overdue" | "due" | "upcoming" | "undated";

function waNumber(raw: string | null): string {
  let d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("92")) return d;
  if (d.startsWith("0")) return "92" + d.slice(1);
  if (d.length === 10) return "92" + d;
  return d;
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function bucketOf(nextISO: string | null): Bucket {
  if (!nextISO) return "undated";
  const t = new Date(nextISO).getTime();
  const today = startOfToday();
  if (t < today) return "overdue";
  if (t <= today + 7 * 86400_000) return "due";
  return "upcoming";
}

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
}

function vehicleLabel(r: ReminderRow) {
  const mm = [r.make, r.model].filter(Boolean).join(" ");
  return mm ? `${mm} (${r.plate})` : r.plate;
}

const TABS: { key: Bucket | "all"; label: string }[] = [
  { key: "overdue", label: "Overdue" },
  { key: "due", label: "Due this week" },
  { key: "upcoming", label: "Upcoming" },
  { key: "undated", label: "No date" },
  { key: "all", label: "All" },
];

export function RemindersManager({
  reminders,
  shopName = "Oilpeaks",
}: {
  reminders: ReminderRow[];
  shopName?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<Bucket | "all">("overdue");
  const [busy, setBusy] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { overdue: 0, due: 0, upcoming: 0, undated: 0, all: reminders.length };
    for (const r of reminders) c[bucketOf(r.nextServiceAt)]++;
    return c;
  }, [reminders]);

  const rows = useMemo(() => {
    if (tab === "all") return reminders;
    return reminders.filter((r) => bucketOf(r.nextServiceAt) === tab);
  }, [tab, reminders]);

  function remind(r: ReminderRow) {
    const num = waNumber(r.mobile);
    const b = bucketOf(r.nextServiceAt);
    const whenPhrase =
      b === "overdue"
        ? `was due on ${fmtDate(r.nextServiceAt)} and is now overdue`
        : r.nextServiceAt
          ? `is due on ${fmtDate(r.nextServiceAt)}`
          : "is due soon";
    const msg =
      `Hi ${r.customer}, this is a reminder from ${shopName} about your ${vehicleLabel(r)}. ` +
      `Your next service ${whenPhrase}. Please visit us or reply to book a slot. Thank you!`;
    const text = encodeURIComponent(msg);
    window.open(num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`, "_blank");
  }

  function serviced(r: ReminderRow) {
    setBusy(r.vid);
    start(async () => {
      await markServiced(r.vid, 3);
      setBusy(null);
      router.refresh();
    });
  }

  function changeDate(r: ReminderRow, value: string) {
    setBusy(r.vid);
    start(async () => {
      await setNextService(r.vid, value ? new Date(value + "T09:00:00").toISOString() : null);
      setBusy(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryTile label="Overdue" value={counts.overdue} tone="danger" icon={<BellRing className="size-4" />} />
        <SummaryTile label="Due this week" value={counts.due} tone="warning" icon={<CalendarClock className="size-4" />} />
        <SummaryTile label="Upcoming" value={counts.upcoming} tone="muted" icon={<Car className="size-4" />} />
        <SummaryTile label="No date set" value={counts.undated} tone="muted" icon={<Car className="size-4" />} />
      </div>

      <Card>
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-line)] px-3 py-2.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                tab === t.key
                  ? "bg-[var(--color-brand-600)] text-white"
                  : "text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
              }`}
            >
              {t.label}
              <span className={`ml-1.5 ${tab === t.key ? "text-white/80" : "text-[var(--color-ink-faint)]"}`}>
                {counts[t.key as string]}
              </span>
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <div className="grid place-items-center gap-2 py-14 text-center">
            <CheckCircle2 className="size-7 text-[var(--color-positive)]" />
            <p className="text-sm text-[var(--color-ink-soft)]">Nothing here — you&apos;re all caught up.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {rows.map((r) => {
              const b = bucketOf(r.nextServiceAt);
              const dateVal = r.nextServiceAt ? new Date(r.nextServiceAt).toISOString().slice(0, 10) : "";
              return (
                <li key={r.vid} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--color-ink)]">{vehicleLabel(r)}</span>
                      <BucketBadge bucket={b} />
                    </div>
                    <p className="mt-0.5 text-[13px] text-[var(--color-ink-soft)]">
                      {r.customer}
                      {r.oilGrade ? ` · ${r.oilGrade}` : ""}
                      {r.mileage ? ` · ${r.mileage.toLocaleString("en-PK")} km` : ""}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[var(--color-ink-faint)]">
                      Last: {fmtDate(r.lastServiceAt)} · Next: {fmtDate(r.nextServiceAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={dateVal}
                      disabled={pending && busy === r.vid}
                      onChange={(e) => changeDate(r, e.target.value)}
                      className="h-9 rounded-lg border border-[var(--color-line)] bg-white px-2 text-[13px] text-[var(--color-ink)] outline-none focus:border-[var(--color-brand-300)] disabled:opacity-50"
                      title="Set next service date"
                    />
                    <button
                      onClick={() => remind(r)}
                      disabled={!r.mobile}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-600)] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-brand-700)] disabled:opacity-40"
                      title={r.mobile ? "Send WhatsApp reminder" : "No mobile number on file"}
                    >
                      <MessageCircle className="size-3.5" /> Remind
                    </button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => serviced(r)}
                      disabled={pending && busy === r.vid}
                    >
                      <CheckCircle2 className="size-3.5" /> Serviced
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="px-1 text-[12px] text-[var(--color-ink-faint)]">
        “Serviced” marks today as the last service and schedules the next one 3 months out. Reminders open a pre-filled
        WhatsApp message you send yourself — no automatic messages are sent.
      </p>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: number;
  tone: "danger" | "warning" | "muted";
  icon: React.ReactNode;
}) {
  const toneCls =
    tone === "danger"
      ? "bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
      : tone === "warning"
        ? "bg-[var(--color-warning-soft)] text-[var(--color-warning)]"
        : "bg-[#f1f3f6] text-[var(--color-ink-soft)]";
  return (
    <Card className="flex items-center gap-3 px-4 py-3">
      <span className={`grid size-9 place-items-center rounded-xl ${toneCls}`}>{icon}</span>
      <div>
        <p className="text-[12px] text-[var(--color-ink-soft)]">{label}</p>
        <p className="text-lg font-semibold tracking-tight text-[var(--color-ink)]">{value}</p>
      </div>
    </Card>
  );
}

function BucketBadge({ bucket }: { bucket: Bucket }) {
  const map: Record<Bucket, { label: string; cls: string }> = {
    overdue: { label: "Overdue", cls: "bg-[var(--color-danger-soft)] text-[var(--color-danger)]" },
    due: { label: "Due this week", cls: "bg-[var(--color-warning-soft)] text-[var(--color-warning)]" },
    upcoming: { label: "Upcoming", cls: "bg-[#f1f3f6] text-[var(--color-ink-soft)]" },
    undated: { label: "No date", cls: "bg-[#f1f3f6] text-[var(--color-ink-faint)]" },
  };
  const { label, cls } = map[bucket];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`}>{label}</span>;
}

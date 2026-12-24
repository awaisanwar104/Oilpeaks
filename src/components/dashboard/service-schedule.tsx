"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Clock, AlertCircle, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type ScheduleRow } from "@/lib/mock-data";

function waNumber(raw: string): string {
  let d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("92")) return d;
  if (d.startsWith("0")) return "92" + d.slice(1);
  if (d.length === 10) return "92" + d;
  return d;
}

const TABS = [
  { key: "all", label: "All" },
  { key: "due-soon", label: "Due Soon" },
  { key: "new", label: "New Customers" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

function StatusPill({ row }: { row: ScheduleRow }) {
  if (row.status === "whatsapp")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-positive-soft)] px-2.5 py-1 text-xs font-medium text-[var(--color-positive)]">
        <MessageCircle className="size-3.5" />
        {row.statusLabel}
      </span>
    );
  if (row.status === "due-soon")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-warning-soft)] px-2.5 py-1 text-xs font-medium text-[var(--color-warning)]">
        <Clock className="size-3.5" />
        {row.statusLabel}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-danger-soft)] px-2.5 py-1 text-xs font-medium text-[var(--color-danger)]">
      <AlertCircle className="size-3.5" />
      {row.statusLabel}
    </span>
  );
}

export function ServiceSchedule({
  data,
  shopName = "Oilpeaks",
}: {
  data: ScheduleRow[];
  shopName?: string;
}) {
  const [tab, setTab] = useState<TabKey>("all");
  const rows =
    tab === "all"
      ? data
      : data.filter((r) => (tab === "due-soon" ? r.isDueSoon : r.isNew));

  function remind(row: ScheduleRow) {
    const num = waNumber(row.mobile);
    const msg =
      `Hi ${row.customer}, this is a reminder from ${shopName}` +
      (row.vehicle ? ` about your ${row.vehicle}` : "") +
      `. Your next service is due${row.nextVisit && row.nextVisit !== "—" ? ` on ${row.nextVisit}` : " soon"}. ` +
      `Please visit us or reply to book a slot. Thank you!`;
    const text = encodeURIComponent(msg);
    const url = num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, "_blank");
  }

  return (
    <Card>
      <div className="flex flex-col gap-3 px-5 pt-4 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            Customers &amp; Service Schedule
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
            Recent visits and upcoming oil-change reminders
          </p>
        </div>
        <div className="flex rounded-lg bg-[#f1f3f6] p-0.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                tab === t.key
                  ? "bg-white text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]",
              )}
            >
              {t.label}
              {t.key === "all" && (
                <span className="ml-1 text-[var(--color-ink-faint)]">
                  ({data.length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile: stacked cards */}
      <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)] sm:hidden">
        {rows.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[var(--color-ink-soft)]">
            {tab === "due-soon"
              ? "No services due in the next 7 days."
              : tab === "new"
                ? "No new customers in the last 30 days."
                : "No customers yet — they appear here after their first invoice."}
          </p>
        )}
        {rows.map((row) => (
          <div key={row.id} className="flex items-start gap-3 px-5 py-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--color-brand-100)] text-xs font-semibold text-[var(--color-brand-700)]">
              {initials(row.customer)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="truncate text-[13px] font-semibold text-[var(--color-ink)]">{row.customer}</div>
                <StatusPill row={row} />
              </div>
              <div className="mt-0.5 truncate text-xs text-[var(--color-ink-faint)]">
                {row.plate} · {row.vehicle}
              </div>
              <div className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
                Next: {row.nextVisit} · Last: {row.lastVisit}
              </div>
              <button
                onClick={() => remind(row)}
                disabled={!row.mobile || row.mobile === "—"}
                className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[var(--color-brand-600)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--color-brand-700)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <MessageCircle className="size-3.5" /> Remind
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
              <th className="px-5 py-2.5 font-medium">Customer &amp; Vehicle</th>
              <th className="px-3 py-2.5 font-medium">Plate &amp; Mobile</th>
              <th className="px-3 py-2.5 font-medium">Next Visit</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-5 py-2.5 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-[var(--color-ink-soft)]">
                  {tab === "due-soon"
                    ? "No services due in the next 7 days."
                    : tab === "new"
                      ? "No new customers in the last 30 days."
                      : "No customers yet — they appear here after their first invoice."}
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-[var(--color-line)] last:border-0 transition-colors hover:bg-[#fafbfc]"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--color-brand-100)] text-xs font-semibold text-[var(--color-brand-700)]">
                      {initials(row.customer)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--color-ink)]">
                        {row.customer}
                      </div>
                      <div className="truncate text-xs text-[var(--color-ink-faint)]">
                        {row.vehicle}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5">
                  <div className="text-[13px] font-medium tnum text-[var(--color-ink)]">
                    {row.plate}
                  </div>
                  <div className="text-xs tnum text-[var(--color-ink-faint)]">
                    {row.mobile}
                  </div>
                </td>
                <td className="px-3 py-3.5">
                  <div className="text-[13px] font-medium text-[var(--color-ink)]">
                    {row.nextVisit}
                  </div>
                  <div className="text-xs text-[var(--color-ink-faint)]">
                    Last: {row.lastVisit}
                  </div>
                </td>
                <td className="px-3 py-3.5">
                  <StatusPill row={row} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    onClick={() => remind(row)}
                    disabled={!row.mobile || row.mobile === "—"}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-brand-600)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-brand-700)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <MessageCircle className="size-3.5" /> Remind
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-5 py-3">
        <span className="text-xs text-[var(--color-ink-faint)]">
          Showing {rows.length} of {data.length}
        </span>
        <Link
          href="/vehicles"
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]"
        >
          View all customers <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </Card>
  );
}

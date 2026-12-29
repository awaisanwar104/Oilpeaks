import { connection } from "next/server";
import { requireManagerPage } from "@/lib/auth";
import Link from "next/link";
import {
  TrendingUp,
  Wallet,
  NotebookPen,
  Receipt,
  ShoppingCart,
  Coins,
  Download,
  Package,
  Users,
  DatabaseBackup,
  ShieldCheck,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { RestoreBackup } from "@/components/settings/restore-backup";
import { getReportSummary } from "@/db/queries";
import { listBackups } from "@/lib/auto-backup";
import { pkr, num } from "@/lib/utils";

function fmtWhen(d: Date) {
  return d.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export const instant = false;

type SP = { from?: string; to?: string; preset?: string };

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

// Resolve a named preset into a from/to range (local-ish; good enough for a shop).
function presetRange(preset: string | undefined): { from?: string; to?: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (preset) {
    case "today":
      return { from: isoDay(new Date(y, m, d)), to: isoDay(new Date(y, m, d)) };
    case "month":
      return { from: isoDay(new Date(y, m, 1)), to: isoDay(new Date(y, m + 1, 0)) };
    case "year":
      return { from: isoDay(new Date(y, 0, 1)), to: isoDay(new Date(y, 11, 31)) };
    case "all":
      return {};
    default:
      return { from: isoDay(new Date(y, m, 1)), to: isoDay(new Date(y, m + 1, 0)) }; // default: this month
  }
}

const PRESETS = [
  { key: "today", label: "Today" },
  { key: "month", label: "This month" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
];

const EXPORTS = [
  { type: "sales", label: "Sales / invoices", icon: TrendingUp, ranged: true },
  { type: "expenses", label: "Expenses", icon: Receipt, ranged: true },
  { type: "purchases", label: "Purchases", icon: ShoppingCart, ranged: true },
  { type: "khata", label: "Khata (who owes)", icon: Users, ranged: false },
  { type: "stock", label: "Stock on hand", icon: Package, ranged: false },
];

export default async function ReportsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  await requireManagerPage();
  const sp = await searchParams;

  // Explicit from/to win; otherwise a preset (default: this month).
  const activePreset = sp.from || sp.to ? "custom" : sp.preset || "month";
  const range = sp.from || sp.to ? { from: sp.from, to: sp.to } : presetRange(sp.preset);

  const [s, storedBackups] = await Promise.all([
    getReportSummary({ from: range.from, to: range.to }),
    listBackups(),
  ]);

  const rangeLabel =
    range.from && range.to
      ? `${range.from} → ${range.to}`
      : range.from
        ? `from ${range.from}`
        : range.to
          ? `up to ${range.to}`
          : "all time";

  const exportQs = range.from || range.to
    ? `?${new URLSearchParams({ ...(range.from ? { from: range.from } : {}), ...(range.to ? { to: range.to } : {}) }).toString()}`
    : "";

  return (
    <div className="space-y-5">
      {/* Range presets */}
      <Card className="flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => {
            const active = activePreset === p.key;
            return (
              <Link
                key={p.key}
                href={`/reports?preset=${p.key}`}
                className={`rounded-lg px-3 py-1.5 text-[13px] font-medium ${
                  active
                    ? "bg-[var(--color-brand-600)] text-white"
                    : "border border-[var(--color-line)] text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
                }`}
              >
                {p.label}
              </Link>
            );
          })}
        </div>
        {/* Custom range */}
        <form method="get" className="flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-ink-soft)]">From</label>
            <input
              type="date"
              name="from"
              defaultValue={range.from ?? ""}
              className="h-9 rounded-lg border border-[var(--color-line)] bg-white px-2.5 text-sm outline-none focus:border-[var(--color-brand-300)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-ink-soft)]">To</label>
            <input
              type="date"
              name="to"
              defaultValue={range.to ?? ""}
              className="h-9 rounded-lg border border-[var(--color-line)] bg-white px-2.5 text-sm outline-none focus:border-[var(--color-brand-300)]"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[var(--color-brand-600)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-brand-700)]"
          >
            Apply
          </button>
          <span className="pb-2 text-xs text-[var(--color-ink-faint)]">Showing: {rangeLabel}</span>
        </form>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat icon={TrendingUp} label="Sales" value={pkr(s.sales)} sub={`${num(s.invoiceCount)} invoices`} />
        <Stat icon={Wallet} tone="positive" label="Collected" value={pkr(s.collected)} sub="Cash actually in" />
        <Stat icon={NotebookPen} tone="warning" label="On khata" value={pkr(s.onKhata)} sub="Still owed to you (now)" />
        <Stat icon={Receipt} tone="danger" label="Expenses" value={pkr(s.expenses)} sub={`${num(s.expenseCount)} entries`} />
        <Stat icon={ShoppingCart} label="Stock-in (purchases)" value={pkr(s.purchases)} sub={`${num(s.purchaseCount)} purchases`} />
        <Stat
          icon={Coins}
          tone={s.net >= 0 ? "positive" : "danger"}
          label="Net (collected − expenses)"
          value={pkr(s.net)}
          sub="Rough cash profit for the range"
        />
      </div>

      {/* Exports */}
      <Card>
        <div className="flex items-center gap-2 px-5 pt-4 pb-1">
          <Download className="size-4 text-[var(--color-brand-600)]" />
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Export to CSV</h3>
        </div>
        <p className="px-5 pb-3 text-[13px] text-[var(--color-ink-soft)]">
          Download a spreadsheet for your accountant. Opens in Excel or Google Sheets. Ranged files use the dates above.
        </p>
        <div className="grid grid-cols-1 gap-px border-t border-[var(--color-line)] bg-[var(--color-line)] sm:grid-cols-2">
          {EXPORTS.map((e) => (
            <a
              key={e.type}
              href={`/api/export/${e.type}${e.ranged ? exportQs : ""}`}
              className="flex items-center justify-between gap-3 bg-white px-5 py-3.5 hover:bg-[#fafbfc]"
            >
              <span className="flex items-center gap-2.5">
                <e.icon className="size-4 text-[var(--color-ink-soft)]" />
                <span className="text-[13px] font-medium text-[var(--color-ink)]">{e.label}</span>
                {!e.ranged && (
                  <span className="rounded-full bg-[#f1f3f6] px-2 py-0.5 text-[10px] font-medium text-[var(--color-ink-faint)]">
                    current
                  </span>
                )}
              </span>
              <Download className="size-4 text-[var(--color-ink-faint)]" />
            </a>
          ))}
        </div>
      </Card>

      {/* Full data backup */}
      <Card className="px-5 py-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-[var(--color-positive)]" />
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Full data backup</h3>
        </div>
        <p className="mt-1 text-[13px] text-[var(--color-ink-soft)]">
          Download a complete copy of your shop&apos;s data (customers, vehicles, products, sales, khata,
          purchases, suppliers, payments) as a single file. Keep it somewhere safe — your phone, Google Drive,
          or email it to yourself. Do this weekly. The file holds no passwords.
        </p>
        <a
          href="/api/export/backup"
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          <DatabaseBackup className="size-4" /> Download full backup
        </a>
        {/* Automatic snapshots */}
        <div className="mt-5 border-t border-[var(--color-line)] pt-4">
          <h4 className="text-[13px] font-semibold text-[var(--color-ink)]">Automatic backups</h4>
          <p className="mt-0.5 text-[12px] text-[var(--color-ink-soft)]">
            Oilpeaks keeps one automatic snapshot of your data, refreshed about once a day when you open the app.
            Download it as a safety net — and take your own full backup regularly.
          </p>
          {storedBackups.length === 0 ? (
            <p className="mt-3 text-[12px] text-[var(--color-ink-faint)]">
              No automatic backup yet — one is taken the next time the app is opened.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[var(--color-line)] overflow-hidden rounded-lg border border-[var(--color-line)]">
              {storedBackups.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 bg-white px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-medium text-[var(--color-ink)]">{fmtWhen(b.createdAt)}</span>
                      <span className="rounded-full bg-[#f1f3f6] px-2 py-0.5 text-[10px] font-medium text-[var(--color-ink-faint)]">
                        {b.kind === "manual" ? "manual" : "auto"}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[var(--color-ink-faint)]">
                      {num(b.counts.invoices ?? 0)} sales · {num(b.counts.customers ?? 0)} customers · {num(b.counts.products ?? 0)} products
                    </div>
                  </div>
                  <a
                    href={`/api/export/backup/stored/${b.id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-line)] px-3 py-1.5 text-[12px] font-medium text-[var(--color-ink)] hover:bg-[#fafbfc]"
                  >
                    <Download className="size-3.5" /> Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-3 text-[12px] text-[var(--color-ink-faint)]">
          Tip: your database (Neon) also keeps automatic recovery for a short window. For a longer safety net,
          upgrade the Neon plan for extended point-in-time restore.
        </p>

        <RestoreBackup />
      </Card>
    </div>
  );
}

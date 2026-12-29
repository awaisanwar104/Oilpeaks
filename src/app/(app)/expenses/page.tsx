import { connection } from "next/server";
import Link from "next/link";
import { Receipt, TrendingDown, TrendingUp, Coins, Boxes, PiggyBank } from "lucide-react";
import { Stat } from "@/components/ui/stat";
import { Card } from "@/components/ui/card";
import { ExpensesManager } from "@/components/expenses/expenses-manager";
import { getExpenses, getProfitSummary } from "@/db/queries";
import { pkr } from "@/lib/utils";

export const instant = false;

type Period = "month" | "year" | "all";
type SP = { period?: string };

function rangeFor(period: Period): { from?: string; to?: string; label: string } {
  const now = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const today = iso(now);
  if (period === "month")
    return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: today, label: "This month" };
  if (period === "year")
    return { from: iso(new Date(now.getFullYear(), 0, 1)), to: today, label: "This year" };
  return { label: "All time" };
}

const PRESETS: { key: Period; label: string }[] = [
  { key: "month", label: "This month" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
];

export default async function ProfitExpensesPage({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  const sp = await searchParams;
  const period: Period = sp.period === "year" || sp.period === "all" ? sp.period : "month";
  const range = rangeFor(period);

  const [p, expenses] = await Promise.all([
    getProfitSummary({ from: range.from, to: range.to }),
    getExpenses(),
  ]);

  const netPositive = p.netProfit >= 0;

  return (
    <div className="space-y-5">
      {/* Period selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-medium text-[var(--color-ink-soft)]">Profit for:</span>
        {PRESETS.map((preset) => {
          const active = preset.key === period;
          return (
            <Link
              key={preset.key}
              href={`/expenses${preset.key === "month" ? "" : `?period=${preset.key}`}`}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                active
                  ? "bg-[var(--color-ink)] text-white"
                  : "border border-[var(--color-line)] bg-white text-[var(--color-ink-soft)] hover:bg-[#f7f8fa]"
              }`}
            >
              {preset.label}
            </Link>
          );
        })}
      </div>

      {/* Profit breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat icon={TrendingUp} tone="positive" label="Sales (revenue)" value={pkr(p.revenue)} sub={`${range.label} · ${p.invoiceCount} sales`} />
        <Stat icon={Boxes} label="Cost of goods" value={pkr(p.cogs)} sub="What the sold items cost you" />
        <Stat icon={Coins} label="Gross profit" value={pkr(p.grossProfit)} sub="Sales − cost of goods" />
        <Stat icon={TrendingDown} tone="danger" label="Expenses" value={pkr(p.expenses)} sub={`${p.expenseCount} entries this period`} />
        <Stat
          icon={PiggyBank}
          tone={netPositive ? "positive" : "danger"}
          label="Net profit"
          value={pkr(p.netProfit)}
          sub="Gross profit − expenses"
        />
      </div>

      <Card className="px-4 py-3 sm:px-5">
        <p className="text-[12px] leading-relaxed text-[var(--color-ink-faint)]">
          <strong className="text-[var(--color-ink-soft)]">How net profit is worked out:</strong> sale price − cost
          price − expenses. Cost of goods uses each product&apos;s cost price (set it on the Products page),
          and services count as pure profit. Each sale records the cost at the time it was made, so changing a
          cost price later won&apos;t alter past profit. Voided sales are excluded.
        </p>
      </Card>

      {/* Expenses list (all entries) */}
      <div>
        <h3 className="mb-2 px-1 text-[13px] font-semibold tracking-tight text-[var(--color-ink)]">
          <Receipt className="mr-1 inline size-4 text-[var(--color-ink-soft)]" /> All expenses
        </h3>
        <ExpensesManager expenses={expenses} />
      </div>
    </div>
  );
}

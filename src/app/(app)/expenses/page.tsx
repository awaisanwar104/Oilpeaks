import { connection } from "next/server";
import { Receipt, TrendingDown, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { getExpenses } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function ExpensesPage() {
  await connection();
  const expenses = await getExpenses();

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const categories = new Set(expenses.map((e) => e.category)).size;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat icon={TrendingDown} tone="danger" label="Total expenses" value={pkr(total)} sub="All recorded" />
        <Stat icon={Tag} label="Categories" value={num(categories)} sub="Expense types" />
        <Stat icon={Receipt} label="Entries" value={num(expenses.length)} sub="Line items" />
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            Expenses
          </h3>
          <Badge tone="neutral">{expenses.length}</Badge>
        </div>
        {expenses.length === 0 ? (
          <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-14 text-center">
            <Receipt className="size-7 text-[var(--color-ink-faint)]" />
            <p className="text-sm text-[var(--color-ink-soft)]">No expenses recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                  <th className="px-5 py-2.5 font-medium">Category</th>
                  <th className="px-3 py-2.5 font-medium">Note</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                    <td className="px-5 py-3"><Badge tone="neutral">{e.category}</Badge></td>
                    <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">{e.note ?? "—"}</td>
                    <td className="px-3 py-3 text-[13px] text-[var(--color-ink-faint)]">{fmt(e.createdAt)}</td>
                    <td className="px-5 py-3 text-right text-[13px] font-semibold tnum text-[var(--color-danger)]">−{pkr(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

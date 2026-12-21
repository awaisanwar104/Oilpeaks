import { connection } from "next/server";
import { Receipt, TrendingDown, Tag } from "lucide-react";
import { Stat } from "@/components/ui/stat";
import { ExpensesManager } from "@/components/expenses/expenses-manager";
import { getExpenses } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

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

      <ExpensesManager expenses={expenses} />
    </div>
  );
}

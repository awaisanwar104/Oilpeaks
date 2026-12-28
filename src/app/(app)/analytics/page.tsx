import { connection } from "next/server";
import { requireManagerPage } from "@/lib/auth";
import { TrendingUp, Wallet, NotebookPen, PiggyBank, BarChart3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { getAnalytics } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

export default async function AnalyticsPage() {
  await connection();
  await requireManagerPage();
  const a = await getAnalytics();
  const net = a.totalSales - a.totalExpenses;
  const maxRev = Math.max(1, ...a.topProducts.map((p) => p.revenue));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={TrendingUp} label="Total sales" value={pkr(a.totalSales)} sub={`${num(a.invoiceCount)} invoices`} />
        <Stat icon={Wallet} tone="positive" label="Collected" value={pkr(a.totalCollected)} sub="Cash received" />
        <Stat icon={NotebookPen} tone="warning" label="Outstanding Khata" value={pkr(a.outstanding)} sub="To recover" />
        <Stat icon={PiggyBank} tone={net >= 0 ? "positive" : "danger"} label="Net (sales − expenses)" value={pkr(net)} sub={`Expenses ${pkr(a.totalExpenses)}`} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <div className="flex items-center gap-2 px-5 pt-4 pb-3">
            <BarChart3 className="size-4 text-[var(--color-brand-600)]" />
            <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
              Top products by revenue
            </h3>
          </div>
          <div className="space-y-3 border-t border-[var(--color-line)] px-5 py-4">
            {a.topProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--color-ink-soft)]">
                No sales yet — revenue appears here once invoices are billed.
              </p>
            ) : (
              a.topProducts.map((p) => (
                <div key={p.name}>
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[var(--color-ink)]">{p.name}</span>
                    <span className="tnum text-[var(--color-ink-soft)]">
                      {pkr(p.revenue)} · {num(p.qty)}×
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#f1f3f6]">
                    <div
                      className="h-full rounded-full bg-[var(--color-brand-500)]"
                      style={{ width: `${(p.revenue / maxRev) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <div className="px-5 pt-4 pb-3">
            <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
              Recent invoices
            </h3>
          </div>
          <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)]">
            {a.recent.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--color-ink-soft)]">
                Nothing billed yet.
              </p>
            ) : (
              a.recent.map((i) => (
                <div key={i.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <div className="text-[13px] font-medium tnum text-[var(--color-ink)]">{i.number}</div>
                    <div className="text-xs text-[var(--color-ink-faint)]">{i.customerName ?? "Walk-in"}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[13px] font-semibold tnum text-[var(--color-ink)]">{pkr(i.total)}</div>
                    <div className="text-xs text-[var(--color-ink-faint)]">{i.paymentType === "khata" ? "Khata" : "Cash"}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

import { connection } from "next/server";
import { TrendingUp, Wallet, NotebookPen, Receipt } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { recentInvoices } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function IncomesPage() {
  await connection();
  const invoices = await recentInvoices(50);

  const total = invoices.reduce((s, i) => s + i.total, 0);
  const collected = invoices.reduce((s, i) => s + i.amountReceived, 0);
  const onKhata = invoices.reduce((s, i) => s + i.remaining, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={TrendingUp} label="Total sales" value={pkr(total)} sub={`${invoices.length} invoices`} />
        <Stat icon={Wallet} tone="positive" label="Collected" value={pkr(collected)} sub="Cash in hand" />
        <Stat icon={NotebookPen} tone="warning" label="On Khata" value={pkr(onKhata)} sub="Unpaid credit" />
        <Stat icon={Receipt} label="Invoices" value={num(invoices.length)} sub="All time" />
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            Sales &amp; Invoices
          </h3>
          <Badge tone="neutral">{invoices.length}</Badge>
        </div>
        {invoices.length === 0 ? (
          <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-14 text-center">
            <Receipt className="size-7 text-[var(--color-ink-faint)]" />
            <p className="text-sm text-[var(--color-ink-soft)]">No invoices yet — bill a vehicle in Quick POS.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                  <th className="px-5 py-2.5 font-medium">Invoice</th>
                  <th className="px-3 py-2.5 font-medium">Customer</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Payment</th>
                  <th className="px-5 py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                    <td className="px-5 py-3 text-[13px] font-medium tnum text-[var(--color-ink)]">{i.number}</td>
                    <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">{i.customerName ?? "Walk-in"}</td>
                    <td className="px-3 py-3 text-[13px] text-[var(--color-ink-faint)]">{fmt(i.createdAt)}</td>
                    <td className="px-3 py-3">
                      {i.paymentType === "khata" ? (
                        <Badge tone="warning">Khata · {pkr(i.remaining)} due</Badge>
                      ) : (
                        <Badge tone="positive">Cash</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-[13px] font-semibold tnum text-[var(--color-ink)]">{pkr(i.total)}</td>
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

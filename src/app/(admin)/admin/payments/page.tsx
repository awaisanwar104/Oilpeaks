import { connection } from "next/server";
import { Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getRecentPayments } from "@/db/admin-queries";
import { pkr } from "@/lib/utils";

export const instant = false;

const METHOD_LABEL: Record<string, string> = {
  cash: "Cash",
  bank: "Bank transfer",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  other: "Other",
};

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function AdminPaymentsPage() {
  await connection();
  const payments = await getRecentPayments(200);
  const total = payments.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-ink)]">Payments</h1>
        <p className="mt-0.5 text-[13px] text-[var(--color-ink-faint)]">
          {payments.length} payment{payments.length === 1 ? "" : "s"} · {pkr(total)} total shown
        </p>
      </div>

      <Card>
        {payments.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-[var(--color-ink-faint)]">
            No payments recorded yet. Record one from a shop on the Shops page.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                  <th className="px-4 py-2.5 font-medium">Shop</th>
                  <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                  <th className="px-3 py-2.5 font-medium">Method</th>
                  <th className="px-3 py-2.5 font-medium">Paid on</th>
                  <th className="px-3 py-2.5 font-medium">Covers until</th>
                  <th className="px-4 py-2.5 font-medium">Note</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#f7f8fa]">
                    <td className="px-4 py-2.5 font-medium text-[var(--color-ink)]">{p.shopName ?? "—"}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[var(--color-ink)]">{pkr(Number(p.amount))}</td>
                    <td className="px-3 py-2.5 text-[var(--color-ink-soft)]">{METHOD_LABEL[p.method] ?? p.method}</td>
                    <td className="px-3 py-2.5 text-[var(--color-ink-soft)]">{fmt(new Date(p.paidAt))}</td>
                    <td className="px-3 py-2.5 text-[var(--color-ink-soft)]">{p.periodEnd ? fmt(new Date(p.periodEnd)) : "—"}</td>
                    <td className="px-4 py-2.5 text-[var(--color-ink-faint)]">
                      {p.note || ""}
                      {p.recordedBy ? <span className="block text-[11px]">by {p.recordedBy}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="flex items-center gap-1.5 px-1 text-[12px] text-[var(--color-ink-faint)]">
        <Wallet className="size-3.5" /> Record a new payment from the Shops page → the card icon on any shop.
      </p>
    </div>
  );
}

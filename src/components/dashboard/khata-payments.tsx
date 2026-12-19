import { Wallet, ArrowRight, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { pkr } from "@/lib/utils";
import { KHATA } from "@/lib/mock-data";

export function KhataPayments() {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Khata &amp; Payments
        </h3>
        <span className="text-xs text-[var(--color-ink-faint)]">Today</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[var(--color-positive-soft)] bg-[var(--color-positive-soft)] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-positive)]">
            <Wallet className="size-3.5" /> Collected
          </div>
          <div className="mt-1.5 text-lg font-semibold tnum text-[var(--color-ink)]">
            {pkr(KHATA.collected)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-warning-soft)] bg-[var(--color-warning-soft)] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-warning)]">
            <Users className="size-3.5" /> Credit (Khata)
          </div>
          <div className="mt-1.5 text-lg font-semibold tnum text-[var(--color-ink)]">
            {pkr(KHATA.credit)}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--color-line)] pt-3.5">
        <span className="text-xs text-[var(--color-ink-soft)]">
          {KHATA.pendingAccounts} fleet accounts pending
        </span>
        <button className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]">
          View Khata <ArrowRight className="size-3.5" />
        </button>
      </div>
    </Card>
  );
}

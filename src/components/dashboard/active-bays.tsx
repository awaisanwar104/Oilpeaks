import { Car, Plus, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";

export type BaySlot = {
  label: string;
  plate: string | null;
  job?: string;
  since?: string;
};

export function ActiveBays({ bays }: { bays: BaySlot[] }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Active Bays
        </h3>
        <button className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]">
          Assign <ArrowRight className="size-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {bays.map((bay, i) => {
          const busy = Boolean(bay.plate);
          return (
            <div
              key={i}
              className={
                busy
                  ? "rounded-xl border border-[var(--color-brand-100)] bg-[var(--color-brand-50)]/60 p-3.5"
                  : "rounded-xl border border-dashed border-[var(--color-line-strong)] bg-[#fafbfc] p-3.5"
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--color-ink-soft)]">
                  {bay.label}
                </span>
                <span
                  className={
                    busy
                      ? "size-2 rounded-full bg-[var(--color-brand-500)]"
                      : "size-2 rounded-full bg-[var(--color-line-strong)]"
                  }
                />
              </div>
              {busy ? (
                <>
                  <div className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold tnum text-[var(--color-ink)]">
                    <Car className="size-4 text-[var(--color-brand-600)]" />
                    {bay.plate}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
                    {bay.job}
                    {bay.since ? ` · ${bay.since}` : ""}
                  </div>
                </>
              ) : (
                <button className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]">
                  <Plus className="size-4" /> Open — assign a car
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

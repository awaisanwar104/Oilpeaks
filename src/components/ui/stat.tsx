import { Card } from "@/components/ui/card";
import { type LucideIcon } from "lucide-react";

export function Stat({
  icon: Icon,
  label,
  value,
  sub,
  tone = "brand",
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "brand" | "positive" | "warning" | "danger";
}) {
  const toneBg = {
    brand: "bg-[var(--color-brand-50)] text-[var(--color-brand-600)]",
    positive: "bg-[var(--color-positive-soft)] text-[var(--color-positive)]",
    warning: "bg-[var(--color-warning-soft)] text-[var(--color-warning)]",
    danger: "bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
  }[tone];
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5">
        <span className={`grid size-9 place-items-center rounded-xl ${toneBg}`}>
          <Icon className="size-[18px]" />
        </span>
        <span className="text-[13px] font-medium text-[var(--color-ink-soft)]">
          {label}
        </span>
      </div>
      <div className="mt-4 text-[26px] font-semibold leading-none tracking-tight tnum text-[var(--color-ink)]">
        {value}
      </div>
      {sub && (
        <div className="mt-2.5 text-xs text-[var(--color-ink-faint)]">{sub}</div>
      )}
    </Card>
  );
}

import {
  TrendingUp,
  Car,
  BellRing,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { pkr, num } from "@/lib/utils";
import { KPIS } from "@/lib/mock-data";

function Kpi({
  icon,
  label,
  value,
  badge,
  foot,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  badge?: React.ReactNode;
  foot: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
            {icon}
          </span>
          <span className="text-[13px] font-medium text-[var(--color-ink-soft)]">
            {label}
          </span>
        </div>
        {badge}
      </div>
      <div className="mt-4 text-[28px] font-semibold leading-none tracking-tight tnum text-[var(--color-ink)]">
        {value}
      </div>
      <div className="mt-2.5 text-xs text-[var(--color-ink-faint)]">{foot}</div>
    </Card>
  );
}

export function KpiCards() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi
        icon={<TrendingUp className="size-[18px]" />}
        label="Today's Sales"
        value={pkr(KPIS.todaySales)}
        badge={
          <Badge tone="positive">
            <ArrowUpRight className="size-3.5" />
            {KPIS.todaySalesChange}%
          </Badge>
        }
        foot={
          <>
            Cash {num(KPIS.cash)} · Wash {num(KPIS.wash)}
          </>
        }
      />
      <Kpi
        icon={<Car className="size-[18px]" />}
        label="Vehicles Serviced"
        value={num(KPIS.vehiclesServiced)}
        badge={
          <Badge tone="brand" dot>
            {KPIS.baysLive} bays live
          </Badge>
        }
        foot={
          <>
            {KPIS.oilChanges} oil · {KPIS.washLube} wash &amp; lube
          </>
        }
      />
      <Kpi
        icon={<BellRing className="size-[18px]" />}
        label="Due Reminders"
        value={num(KPIS.dueReminders)}
        badge={<Badge tone="warning">This week</Badge>}
        foot="Ready for WhatsApp follow-up"
      />
      <Kpi
        icon={<AlertTriangle className="size-[18px]" />}
        label="Low Stock Alerts"
        value={`${KPIS.lowStockCount} items`}
        badge={<Badge tone="danger">Reorder</Badge>}
        foot="Shell 5W-30 &amp; filters running low"
      />
    </div>
  );
}

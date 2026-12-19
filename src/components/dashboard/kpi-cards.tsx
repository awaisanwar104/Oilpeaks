import { TrendingUp, Car, BellRing, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { pkr, num } from "@/lib/utils";

export type DashKpis = {
  todaySales: number;
  collected: number;
  creditToday: number;
  vehiclesServiced: number;
  dueReminders: number;
  lowStockCount: number;
  baysLive: number;
};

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

export function KpiCards({ kpis }: { kpis: DashKpis }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi
        icon={<TrendingUp className="size-[18px]" />}
        label="Today's Sales"
        value={pkr(kpis.todaySales)}
        badge={
          kpis.todaySales > 0 ? (
            <Badge tone="positive" dot>
              Live
            </Badge>
          ) : (
            <Badge tone="neutral">No sales yet</Badge>
          )
        }
        foot={
          <>
            Collected {num(kpis.collected)} · Khata {num(kpis.creditToday)}
          </>
        }
      />
      <Kpi
        icon={<Car className="size-[18px]" />}
        label="Vehicles Serviced"
        value={num(kpis.vehiclesServiced)}
        badge={
          <Badge tone="brand" dot>
            {kpis.baysLive} bays live
          </Badge>
        }
        foot="Invoices billed today"
      />
      <Kpi
        icon={<BellRing className="size-[18px]" />}
        label="Due Reminders"
        value={num(kpis.dueReminders)}
        badge={<Badge tone="warning">This week</Badge>}
        foot="Ready for WhatsApp follow-up"
      />
      <Kpi
        icon={<AlertTriangle className="size-[18px]" />}
        label="Low Stock Alerts"
        value={`${kpis.lowStockCount} items`}
        badge={
          kpis.lowStockCount > 0 ? (
            <Badge tone="danger">Reorder</Badge>
          ) : (
            <Badge tone="positive">Healthy</Badge>
          )
        }
        foot="Below minimum stock level"
      />
    </div>
  );
}

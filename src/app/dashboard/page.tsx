import { KpiCards } from "@/components/dashboard/kpi-cards";
import { ActiveBays } from "@/components/dashboard/active-bays";
import { ServiceSchedule } from "@/components/dashboard/service-schedule";
import { LowStockWatch } from "@/components/dashboard/low-stock-watch";
import { KhataPayments } from "@/components/dashboard/khata-payments";

export default function DashboardPage() {
  return (
    <div className="space-y-5">
      <KpiCards />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Main column */}
        <div className="space-y-5 xl:col-span-2">
          <ActiveBays />
          <ServiceSchedule />
        </div>

        {/* Right rail */}
        <div className="space-y-5">
          <LowStockWatch />
          <KhataPayments />
        </div>
      </div>
    </div>
  );
}

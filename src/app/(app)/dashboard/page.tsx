import { KpiCards } from "@/components/dashboard/kpi-cards";
import { ActiveBays, type BaySlot } from "@/components/dashboard/active-bays";
import { ServiceSchedule } from "@/components/dashboard/service-schedule";
import { LowStockWatch } from "@/components/dashboard/low-stock-watch";
import { KhataPayments } from "@/components/dashboard/khata-payments";
import { connection } from "next/server";
import { getDashboard } from "@/db/queries";
import type { ScheduleRow } from "@/lib/mock-data";

export const instant = false;

function fmtDate(d: Date | null) {
  if (!d) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function DashboardPage() {
  await connection();
  const data = await getDashboard();
  const now = Date.now();

  const schedule: ScheduleRow[] = data.schedule.map((v, i) => {
    const next = v.nextServiceAt?.getTime() ?? now + 9e9;
    const days = Math.round((next - now) / 86400_000);
    let status: ScheduleRow["status"] = "whatsapp";
    let statusLabel = "Sent via WhatsApp";
    if (days < 0) {
      status = "overdue";
      statusLabel = `Overdue ${Math.abs(days)}d`;
    } else if (days <= 3) {
      status = "due-soon";
      statusLabel = `Due in ${days}d`;
    }
    return {
      id: v.vid ?? String(i),
      customer: v.customer,
      vehicle: [v.make, v.model].filter(Boolean).join(" ") +
        (v.oilGrade ? ` · ${v.oilGrade}` : ""),
      service: "Oil change",
      plate: v.plate,
      mobile: v.mobile ?? "—",
      nextVisit: fmtDate(v.nextServiceAt),
      lastVisit: fmtDate(v.lastServiceAt),
      mileage: "—",
      status,
      statusLabel,
      group: days <= 7 ? "due-soon" : "new",
    };
  });

  const bays: BaySlot[] = [
    data.bays[0]
      ? {
          label: "Bay 1",
          plate: data.bays[0].plate,
          job: [data.bays[0].make, data.bays[0].model]
            .filter(Boolean)
            .join(" "),
        }
      : { label: "Bay 1", plate: null },
    data.bays[1]
      ? {
          label: "Bay 2",
          plate: data.bays[1].plate,
          job: [data.bays[1].make, data.bays[1].model]
            .filter(Boolean)
            .join(" "),
        }
      : { label: "Bay 2", plate: null },
    { label: "Bay 3", plate: null },
  ];

  return (
    <div className="space-y-5">
      <KpiCards kpis={{ ...data.kpis, baysLive: data.bays.length }} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <ActiveBays bays={bays} />
          <ServiceSchedule data={schedule} />
        </div>
        <div className="space-y-5">
          <LowStockWatch
            items={data.lowStock.map((p) => ({
              id: p.id,
              name: p.name,
              pack: p.pack,
              stock: p.stock,
              minStock: p.minStock,
            }))}
          />
          <KhataPayments
            data={{
              collected: data.kpis.collected,
              credit: data.outstandingKhata,
              pendingAccounts: data.pendingKhata,
            }}
          />
        </div>
      </div>
    </div>
  );
}

import { KpiCards } from "@/components/dashboard/kpi-cards";
import { ActiveBays } from "@/components/dashboard/active-bays";
import { ServiceSchedule } from "@/components/dashboard/service-schedule";
import { LowStockWatch } from "@/components/dashboard/low-stock-watch";
import { KhataPayments } from "@/components/dashboard/khata-payments";
import { connection } from "next/server";
import { getDashboard } from "@/db/queries";
import { requireShopId } from "@/lib/auth";
import { maybeAutoBackup } from "@/lib/auto-backup";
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
  // Lazy daily snapshot: takes an automatic backup at most once a day when the
  // shop opens the app. Best-effort; its own failures never surface here.
  try {
    await maybeAutoBackup(await requireShopId());
  } catch {
    /* ignore */
  }
  const now = Date.now();
  const weekAhead = now + 7 * 86400_000;
  const monthAgo = now - 30 * 86400_000;
  const shopName = data.shopName;

  const schedule: ScheduleRow[] = data.schedule.map((v, i) => {
    const next = v.nextServiceAt?.getTime() ?? null;
    const isDueSoon = next !== null && next <= weekAhead;
    const isNew = v.createdAt ? v.createdAt.getTime() >= monthAgo : false;

    let status: ScheduleRow["status"] = "whatsapp";
    let statusLabel = "Active";
    if (next !== null) {
      const days = Math.round((next - now) / 86400_000);
      if (days < 0) {
        status = "overdue";
        statusLabel = `Overdue ${Math.abs(days)}d`;
      } else if (days <= 7) {
        status = "due-soon";
        statusLabel = `Due in ${days}d`;
      } else {
        statusLabel = "Scheduled";
      }
    } else {
      statusLabel = isNew ? "New customer" : "Active";
    }

    return {
      id: v.cid ?? String(i),
      customer: v.customer,
      vehicle:
        [v.make, v.model].filter(Boolean).join(" ") +
          (v.oilGrade ? ` · ${v.oilGrade}` : "") || "No vehicle on file",
      service: "Oil change",
      plate: v.plate ?? "—",
      mobile: v.mobile ?? "—",
      nextVisit: fmtDate(v.nextServiceAt),
      lastVisit: fmtDate(v.lastServiceAt),
      mileage: "—",
      status,
      statusLabel,
      isDueSoon,
      isNew,
    };
  });

  return (
    <div className="space-y-5">
      <KpiCards kpis={{ ...data.kpis, baysLive: data.baySessions.length }} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <ActiveBays
            bayCount={data.bayCount}
            sessions={data.baySessions.map((b) => ({
              bayNo: b.bayNo,
              label: b.label,
              note: b.note,
              startedAt: b.startedAt,
            }))}
            customers={data.customers}
          />
          <ServiceSchedule data={schedule} shopName={shopName} />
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
            suppliers={data.suppliers.map((s) => ({ id: s.id, name: s.name, mobile: s.mobile }))}
            products={data.products}
            shopName={shopName}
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

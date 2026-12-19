import { connection } from "next/server";
import { Car, Users, NotebookPen, MessageCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { getKhataCustomers } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
}
function fmt(d: Date | null) {
  return d
    ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
}

export default async function VehiclesPage() {
  await connection();
  const rows = await getKhataCustomers();

  const totalKhata = rows.reduce((s, r) => s + r.khataBalance, 0);
  const withKhata = rows.filter((r) => r.khataBalance > 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat icon={Car} label="Vehicles" value={num(rows.length)} sub="Registered vehicles" />
        <Stat icon={NotebookPen} tone="warning" label="Khata outstanding" value={pkr(totalKhata)} sub={`${withKhata.length} accounts with balance`} />
        <Stat icon={Users} label="Customers" value={num(rows.length)} sub="Active customers" />
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            Vehicles &amp; Khata
          </h3>
          <Badge tone="neutral">{rows.length} vehicles</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                <th className="px-5 py-2.5 font-medium">Customer &amp; Vehicle</th>
                <th className="px-3 py-2.5 font-medium">Plate</th>
                <th className="px-3 py-2.5 font-medium">Last service</th>
                <th className="px-3 py-2.5 text-right font-medium">Khata</th>
                <th className="px-5 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id + i} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--color-brand-100)] text-xs font-semibold text-[var(--color-brand-700)]">
                        {initials(r.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--color-ink)]">{r.name}</div>
                        <div className="truncate text-xs text-[var(--color-ink-faint)]">
                          {[r.make, r.model].filter(Boolean).join(" ") || "—"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[13px] font-medium tnum text-[var(--color-ink)]">{r.plate ?? "—"}</td>
                  <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">{fmt(r.lastServiceAt)}</td>
                  <td className="px-3 py-3 text-right">
                    {r.khataBalance > 0 ? (
                      <span className="rounded-md bg-[var(--color-warning-soft)] px-2 py-1 text-xs font-semibold tnum text-[var(--color-warning)]">
                        {pkr(r.khataBalance)}
                      </span>
                    ) : (
                      <span className="text-xs text-[var(--color-positive)]">Clear</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-soft)] hover:bg-[#f1f3f6] hover:text-[var(--color-ink)]">
                      <MessageCircle className="size-3.5" /> Remind
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

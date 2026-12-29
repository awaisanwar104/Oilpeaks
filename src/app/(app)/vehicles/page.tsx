import { connection } from "next/server";
import { Car, Users, NotebookPen } from "lucide-react";
import { Stat } from "@/components/ui/stat";
import { VehiclesManager } from "@/components/vehicles/vehicles-manager";
import { getKhataCustomers } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await connection();
  const { q } = await searchParams;
  const rows = await getKhataCustomers();

  const totalKhata = rows.reduce((s, r) => s + r.khataBalance, 0);
  const withKhata = rows.filter((r) => r.khataBalance > 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat icon={Car} label="Vehicles" value={num(rows.filter((r) => r.plate).length)} sub="Registered vehicles" />
        <Stat icon={NotebookPen} tone="warning" label="Khata outstanding" value={pkr(totalKhata)} sub={`${withKhata.length} accounts with balance`} />
        <Stat icon={Users} label="Customers" value={num(rows.length)} sub="Active customers" />
      </div>

      <VehiclesManager rows={rows} initialQuery={q ?? ""} />
    </div>
  );
}

import { connection } from "next/server";
import { getSuppliers } from "@/db/queries";
import { SuppliersManager } from "@/components/suppliers/suppliers-manager";

export const instant = false;

export default async function SuppliersPage() {
  await connection();
  const rows = await getSuppliers();
  return (
    <SuppliersManager
      suppliers={rows.map((s) => ({
        id: s.id,
        name: s.name,
        mobile: s.mobile,
        note: s.note,
        payableBalance: Number(s.payableBalance ?? 0),
      }))}
    />
  );
}

import { connection } from "next/server";
import { getAdminShops } from "@/db/admin-queries";
import { AdminShopsManager } from "@/components/admin/admin-shops-manager";

export const instant = false;

export default async function AdminShopsPage() {
  await connection();
  const shops = await getAdminShops();
  return (
    <AdminShopsManager
      shops={shops.map((s) => ({
        ...s,
        subUntil: s.subUntil ? s.subUntil.toISOString() : null,
        lastSaleAt: s.lastSaleAt ? s.lastSaleAt.toISOString() : null,
        createdAt: s.createdAt.toISOString(),
      }))}
    />
  );
}

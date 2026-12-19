import { connection } from "next/server";
import { PosTerminal } from "@/components/pos/pos-terminal";
import { getCatalog, getCustomersWithVehicles } from "@/db/queries";
import type { CatalogItem, CatalogKind, PosCustomer } from "@/lib/pos-data";

export const instant = false;

export default async function PosPage() {
  await connection();
  const [products, customerRows] = await Promise.all([
    getCatalog(),
    getCustomersWithVehicles(),
  ]);

  const catalog: CatalogItem[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    pack: p.pack ?? undefined,
    price: p.price,
    kind: p.kind as CatalogKind,
    isService: p.isService,
  }));

  const customers: PosCustomer[] = customerRows
    .filter((c) => c.plate)
    .map((c) => ({
      id: c.id,
      name: c.name,
      mobile: c.mobile ?? "",
      plate: c.plate ?? "",
      vehicle: [c.make, c.model].filter(Boolean).join(" "),
      lastService: c.lastServiceAt
        ? c.lastServiceAt.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "—",
      khataBalance: c.khataBalance,
    }));

  return <PosTerminal catalog={catalog} customers={customers} />;
}

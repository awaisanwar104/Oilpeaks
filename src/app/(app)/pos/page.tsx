import { connection } from "next/server";
import { PosTerminal } from "@/components/pos/pos-terminal";
import { getCatalog, getCustomersWithVehicles, getShop } from "@/db/queries";
import type { CatalogItem, PosCustomer } from "@/lib/pos-data";

export const instant = false;

export default async function PosPage() {
  await connection();
  const [products, customerRows, shop] = await Promise.all([
    getCatalog(),
    getCustomersWithVehicles(),
    getShop(),
  ]);

  const catalog: CatalogItem[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    pack: p.pack ?? undefined,
    price: p.price,
    kind: p.kind,
    isService: p.isService,
    stock: p.stock,
  }));

  // Include customers without a vehicle too, so Khata-only customers are
  // searchable and selectable in POS.
  const customers: PosCustomer[] = customerRows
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

  return (
    <PosTerminal
      catalog={catalog}
      customers={customers}
      shopName={shop?.name ?? "Oilpeaks"}
      shopPhone={shop?.phone ?? ""}
      taxPercent={shop?.taxPercent ?? 0}
    />
  );
}

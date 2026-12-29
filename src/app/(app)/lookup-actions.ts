"use server";

import { getCatalog } from "@/db/queries";

export type PriceItem = {
  id: string;
  name: string;
  pack: string | null;
  price: number;
  stock: number;
  isService: boolean;
};

/** Minimal product list for the header "Check Price" lookup. Shop-scoped via
 *  getCatalog (which calls requireShopId). Loaded once when the lookup opens. */
export async function lookupCatalog(): Promise<PriceItem[]> {
  const rows = await getCatalog();
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    pack: p.pack ?? null,
    price: p.price,
    stock: p.stock,
    isService: p.isService,
  }));
}

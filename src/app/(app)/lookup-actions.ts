"use server";

import { getCatalog } from "@/db/queries";

export type PriceItem = {
  id: string;
  name: string;
  pack: string | null;
  category: string | null;
  price: number;
  stock: number;
  isService: boolean;
};

/** Minimal product list for the header "Check Price" estimate builder.
 *  Shop-scoped via getCatalog (which calls requireShopId). Loaded once when
 *  the lookup opens, then searched/filtered on the client. */
export async function lookupCatalog(): Promise<PriceItem[]> {
  const rows = await getCatalog();
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    pack: p.pack ?? null,
    category: p.kind ?? null,
    price: p.price,
    stock: p.stock,
    isService: p.isService,
  }));
}

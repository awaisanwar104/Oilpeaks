import "server-only";
import { randomUUID } from "crypto";
import { db } from "./index";
import { categories } from "./schema";

/** Starter categories every new shop gets; fully editable afterwards. */
export const DEFAULT_CATEGORIES: { name: string; isService: boolean }[] = [
  { name: "Engine Oil", isService: false },
  { name: "Oil Filter", isService: false },
  { name: "Air Filter", isService: false },
  { name: "Accessory", isService: false },
  { name: "Battery", isService: false },
  { name: "Tyre", isService: false },
  { name: "Service", isService: true },
  { name: "Car Wash", isService: true },
];

/** Insert the starter categories for a freshly created shop. */
export async function seedShopDefaults(shopId: string) {
  await db.insert(categories).values(
    DEFAULT_CATEGORIES.map((c, i) => ({
      id: randomUUID(),
      shopId,
      name: c.name,
      isService: c.isService,
      sortOrder: i,
    })),
  );
}

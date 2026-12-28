import "server-only";
import { sql, desc, eq } from "drizzle-orm";
import { db } from "./index";
import { shops, users, invoices } from "./schema";
import { requireSuperAdmin } from "@/lib/auth";

export type AdminShopRow = {
  id: string;
  name: string;
  ownerEmail: string | null;
  status: string;
  plan: string;
  subStatus: string;
  subUntil: Date | null;
  users: number;
  sales: number;
  lastSaleAt: Date | null;
  createdAt: Date;
};

/** Platform-wide snapshot for the admin overview. */
export async function getAdminOverview() {
  await requireSuperAdmin();
  const [shopRows, userCount, byStatus, byPlan] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(shops).then((r) => Number(r[0]?.n ?? 0)),
    db.select({ n: sql<number>`count(*)` }).from(users).then((r) => Number(r[0]?.n ?? 0)),
    db
      .select({ status: shops.status, n: sql<number>`count(*)` })
      .from(shops)
      .groupBy(shops.status),
    db
      .select({ plan: shops.plan, n: sql<number>`count(*)` })
      .from(shops)
      .groupBy(shops.plan),
  ]);

  const statusMap = Object.fromEntries(byStatus.map((r) => [r.status, Number(r.n)]));
  return {
    totalShops: shopRows,
    totalUsers: userCount,
    active: statusMap["active"] ?? 0,
    suspended: statusMap["suspended"] ?? 0,
    byPlan: byPlan.map((r) => ({ plan: r.plan, count: Number(r.n) })),
  };
}

/** Every shop with owner, plan/subscription and light activity stats. */
export async function getAdminShops(): Promise<AdminShopRow[]> {
  await requireSuperAdmin();

  const rows = await db.select().from(shops).orderBy(desc(shops.createdAt));

  // User counts + a representative owner (a manager) per shop.
  const userRows = await db
    .select({ shopId: users.shopId, email: users.email, role: users.role })
    .from(users);
  const invRows = await db
    .select({
      shopId: invoices.shopId,
      n: sql<number>`count(*)`,
      last: sql<Date | null>`max(${invoices.createdAt})`,
    })
    .from(invoices)
    .groupBy(invoices.shopId);

  const userCountByShop = new Map<string, number>();
  const ownerByShop = new Map<string, string>();
  for (const u of userRows) {
    userCountByShop.set(u.shopId, (userCountByShop.get(u.shopId) ?? 0) + 1);
    // Prefer the first manager's email as the "owner".
    if (!ownerByShop.has(u.shopId) && u.role === "manager" && u.email) ownerByShop.set(u.shopId, u.email);
  }
  const invByShop = new Map(invRows.map((r) => [r.shopId, { n: Number(r.n), last: r.last }]));

  return rows.map((s) => ({
    id: s.id,
    name: s.name,
    ownerEmail: ownerByShop.get(s.id) ?? null,
    status: s.status,
    plan: s.plan,
    subStatus: s.subStatus,
    subUntil: s.subUntil,
    users: userCountByShop.get(s.id) ?? 0,
    sales: invByShop.get(s.id)?.n ?? 0,
    lastSaleAt: invByShop.get(s.id)?.last ?? null,
    createdAt: s.createdAt,
  }));
}

/** Does any user already use this email? (used before onboarding a shop) */
export async function emailExists(email: string): Promise<boolean> {
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, email.trim().toLowerCase()));
  return !!u;
}

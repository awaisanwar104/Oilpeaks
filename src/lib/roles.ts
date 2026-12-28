// Staff roles and what each may do. Pure module (safe to import anywhere).
//
// manager  — the owner / full access to everything.
// cashier  — front-counter: billing, khata, customers, stock levels.
// mechanic — workshop: jobs, vehicles, reminders.
//
// Managers can do everything; the sensitive capabilities (settings, staff,
// reports, voiding a sale, managing suppliers/purchases) are manager-only.

export type Role = "manager" | "cashier" | "mechanic";

export const ROLES: Role[] = ["manager", "cashier", "mechanic"];

export const ROLE_LABELS: Record<Role, string> = {
  manager: "Manager",
  cashier: "Cashier",
  mechanic: "Mechanic",
};

export const ROLE_HINTS: Record<Role, string> = {
  manager: "Full access — reports, settings, staff, everything",
  cashier: "Billing, khata, customers & stock — no reports or settings",
  mechanic: "POS, vehicles & service reminders only",
};

/** An unknown/missing role (e.g. an older session token) is treated as the
 *  owner so nobody is ever locked out of their own shop. */
export function normalizeRole(r: string | null | undefined): Role {
  return r === "cashier" || r === "mechanic" ? r : "manager";
}

// Routes each staff role may open. Managers get everything (null = all).
const STAFF_ROUTES: Record<Exclude<Role, "manager">, string[]> = {
  cashier: ["/dashboard", "/pos", "/incomes", "/invoices", "/vehicles", "/reminders", "/products"],
  mechanic: ["/dashboard", "/pos", "/vehicles", "/reminders"],
};

export function allowedRoutes(role: Role): string[] | null {
  return role === "manager" ? null : STAFF_ROUTES[role];
}

export function canAccess(role: Role, href: string): boolean {
  const allowed = allowedRoutes(role);
  if (allowed === null) return true;
  return allowed.some((r) => href === r || href.startsWith(r + "/"));
}

export function isManager(role: Role): boolean {
  return role === "manager";
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import { eq } from "drizzle-orm";
import { AppShell } from "@/components/layout/app-shell";
import { getSession, isSuperAdmin } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { db } from "@/db";
import { shops } from "@/db/schema";
import { ShopSuspended } from "@/components/layout/shop-suspended";
import { isExpired } from "@/lib/subscription";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Oilpeaks — Auto Service POS",
  description:
    "Oilpeaks: fast cloud POS for oil-change, lube, tyre and car-wash shops. Bill in seconds, track vehicles, manage Khata and keep cars coming back.",
};

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  const role = normalizeRole(session?.role);
  const admin = await isSuperAdmin();

  // A shop the platform owner suspended is locked out of the whole app.
  // An expired subscription only shows a soft banner (no hard lockout).
  let suspended = false;
  let subExpired = false;
  if (session?.shopId) {
    try {
      const [s] = await db
        .select({ status: shops.status, subStatus: shops.subStatus, subUntil: shops.subUntil })
        .from(shops)
        .where(eq(shops.id, session.shopId));
      suspended = s?.status === "suspended";
      subExpired = !!s && isExpired(s.subStatus, s.subUntil);
    } catch {
      /* best-effort: never let this check break the app */
    }
  }

  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        {suspended ? (
          <ShopSuspended />
        ) : (
          <AppShell userName={session?.name ?? "My Shop"} role={role} isAdmin={admin} subExpired={subExpired}>
            {children}
          </AppShell>
        )}
      </body>
    </html>
  );
}

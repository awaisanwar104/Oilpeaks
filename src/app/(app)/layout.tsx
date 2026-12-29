import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import { pwaMetadata, pwaViewport } from "@/lib/pwa-metadata";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { eq } from "drizzle-orm";
import { AppShell } from "@/components/layout/app-shell";
import { getSession, isSuperAdmin } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { db } from "@/db";
import { shops } from "@/db/schema";
import { ShopSuspended } from "@/components/layout/shop-suspended";
import { isExpired, isPastGrace, daysLeft, GRACE_DAYS } from "@/lib/subscription";
import { getActiveAnnouncements } from "@/db/queries";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  ...pwaMetadata,
  title: "Oilpeaks — Auto Service POS",
  description:
    "Oilpeaks: fast cloud POS for oil-change, lube, tyre and car-wash shops. Bill in seconds, track vehicles, manage Khata and keep cars coming back.",
};

export const viewport: Viewport = pwaViewport;

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  const role = normalizeRole(session?.role);
  const admin = await isSuperAdmin();

  // Lockout rules:
  //  - the platform owner suspended the shop, OR
  //  - the subscription lapsed and the 3-day grace window has passed (auto).
  // Within grace, an expired subscription only shows a soft banner.
  let suspended = false;
  let suspendReason: "suspended" | "expired" = "suspended";
  let subExpired = false;
  let graceLeft = 0; // days left before auto-lockout
  if (session?.shopId) {
    try {
      const [s] = await db
        .select({ status: shops.status, subStatus: shops.subStatus, subUntil: shops.subUntil })
        .from(shops)
        .where(eq(shops.id, session.shopId));
      if (s) {
        const pastGrace = isPastGrace(s.subStatus, s.subUntil);
        if (s.status === "suspended") {
          suspended = true;
          suspendReason = "suspended";
        } else if (pastGrace) {
          suspended = true;
          suspendReason = "expired";
        }
        subExpired = !suspended && isExpired(s.subStatus, s.subUntil);
        if (subExpired) {
          const d = daysLeft(s.subUntil);
          graceLeft = d === null ? GRACE_DAYS : Math.max(0, d + GRACE_DAYS);
        }
      }
    } catch {
      /* best-effort: never let this check break the app */
    }
  }

  // Active platform announcements (shown as a dismissible banner), only for a
  // shop that still has access.
  let announcements: { id: string; title: string; body: string; level: string }[] = [];
  if (session?.shopId && !suspended) {
    try {
      announcements = await getActiveAnnouncements();
    } catch {
      /* best-effort */
    }
  }

  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        <ServiceWorkerRegister />
        {suspended ? (
          <ShopSuspended reason={suspendReason} />
        ) : (
          <AppShell
            userName={session?.name ?? "My Shop"}
            role={role}
            isAdmin={admin}
            subExpired={subExpired}
            graceLeft={graceLeft}
            announcements={announcements}
          >
            {children}
          </AppShell>
        )}
        {!suspended && <InstallPrompt />}
      </body>
    </html>
  );
}

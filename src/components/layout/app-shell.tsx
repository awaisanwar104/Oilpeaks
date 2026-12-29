"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { BottomNav } from "./bottom-nav";
import { NewSaleFab } from "./new-sale-fab";
import { OfflineSync } from "@/components/pwa/offline-sync";
import { AnnouncementsBanner } from "./announcements-banner";
import { NAV_ITEMS } from "@/lib/nav";
import { canAccess, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

function titleFor(pathname: string) {
  const match = NAV_ITEMS.find(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/"),
  );
  if (match?.href === "/dashboard") return "Shop Overview";
  return match?.label ?? "Oilpeaks";
}

export function AppShell({
  children,
  userName = "My Shop",
  role = "manager",
  isAdmin = false,
  subExpired = false,
  graceLeft = 0,
  announcements = [],
}: {
  children: React.ReactNode;
  userName?: string;
  role?: Role;
  isAdmin?: boolean;
  subExpired?: boolean;
  graceLeft?: number;
  announcements?: { id: string; title: string; body: string; level: string }[];
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const title = titleFor(pathname);
  const items = NAV_ITEMS.filter((i) => canAccess(role, i.href));
  if (isAdmin) items.push({ label: "Platform Admin", href: "/admin", icon: ShieldCheck });

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--color-canvas)]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--color-line)] lg:block">
        <Sidebar items={items} />
      </aside>

      {/* Mobile sidebar */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={cn(
            "absolute inset-0 bg-black/30 transition-opacity",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <aside
          className={cn(
            "absolute left-0 top-0 h-full w-72 max-w-[82%] border-r border-[var(--color-line)] shadow-xl transition-transform duration-200",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Sidebar items={items} onNavigate={() => setMobileOpen(false)} />
        </aside>
      </div>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} userName={userName} onMenu={() => setMobileOpen(true)} />
        {announcements.length > 0 && <AnnouncementsBanner items={announcements} />}
        {subExpired && (
          <div className="border-b border-[var(--color-warning)] bg-[var(--color-warning-soft)] px-4 py-2 text-center text-[13px] font-medium text-[var(--color-warning)] sm:px-6">
            Your Oilpeaks subscription has expired.{" "}
            {graceLeft > 0
              ? `Please renew within ${graceLeft} day${graceLeft === 1 ? "" : "s"} to avoid interruption.`
              : "Please renew to keep using all features."}
          </div>
        )}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] px-4 py-5 pb-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+1rem)] sm:px-6 sm:py-6 lg:pb-6">
            {children}
          </div>
        </main>
      </div>

      {/* Offline-sale queue status + auto-sync (app-wide) */}
      <OfflineSync />

      {/* Mobile: floating New Sale button + bottom tab bar */}
      <NewSaleFab role={role} />
      <BottomNav role={role} onMore={() => setMobileOpen(true)} />
    </div>
  );
}

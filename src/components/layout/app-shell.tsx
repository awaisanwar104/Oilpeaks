"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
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
}: {
  children: React.ReactNode;
  userName?: string;
  role?: Role;
  isAdmin?: boolean;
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
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 sm:py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

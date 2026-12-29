"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Zap, ReceiptText, Car, Menu, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { canAccess, type Role } from "@/lib/roles";

type Tab = { label: string; href: string; icon: LucideIcon };

// The five most-used destinations for the thumb bar. The rest live behind "More".
const TABS: Tab[] = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Sell", href: "/pos", icon: Zap },
  { label: "Invoices", href: "/invoices", icon: ReceiptText },
  { label: "Vehicles", href: "/vehicles", icon: Car },
];

/** Mobile-only bottom tab bar — thumb-reachable navigation, like a native app.
 *  Hidden on lg+ where the sidebar takes over. */
export function BottomNav({ role, onMore }: { role: Role; onMore: () => void }) {
  const pathname = usePathname();
  const tabs = TABS.filter((t) => canAccess(role, t.href));

  function active(href: string) {
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-line)] bg-white/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5" style={{ height: "var(--bottom-nav-h)" }}>
        {tabs.map((t) => {
          const on = active(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition-colors active:scale-95",
                on ? "text-[var(--color-brand-600)]" : "text-[var(--color-ink-faint)]",
              )}
            >
              <t.icon className="size-[22px]" strokeWidth={on ? 2.4 : 2} />
              {t.label}
            </Link>
          );
        })}
        <button
          onClick={onMore}
          className="flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium text-[var(--color-ink-faint)] transition-colors active:scale-95"
        >
          <Menu className="size-[22px]" strokeWidth={2} />
          More
        </button>
      </div>
    </nav>
  );
}

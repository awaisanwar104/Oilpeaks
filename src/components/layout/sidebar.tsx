"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Droplets, X } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import { pkr } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-[var(--color-sidebar)]">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-[var(--color-line)]">
        <div className="grid size-9 place-items-center rounded-xl bg-[var(--color-brand-600)] text-white shadow-sm">
          <Droplets className="size-5" strokeWidth={2.4} />
        </div>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold leading-tight tracking-tight text-[var(--color-ink)]">
            Oilpeaks
          </div>
          <div className="truncate text-xs text-[var(--color-ink-faint)]">
            Car Geek Auto Spa
          </div>
        </div>
        {onNavigate && (
          <button
            onClick={onNavigate}
            className="ml-auto grid size-8 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#f1f3f6] lg:hidden"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-[var(--color-brand-50)] text-[var(--color-brand-700)]"
                      : "text-[var(--color-ink-soft)] hover:bg-[#f5f6f8] hover:text-[var(--color-ink)]",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0",
                      active
                        ? "text-[var(--color-brand-600)]"
                        : "text-[var(--color-ink-faint)] group-hover:text-[var(--color-ink-soft)]",
                    )}
                    strokeWidth={2.1}
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Messaging credits */}
      <div className="p-3">
        <div className="rounded-xl border border-[var(--color-line)] bg-[#fafbfc] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--color-ink-soft)]">
              Messaging Credits
            </span>
            <span className="rounded-full bg-[var(--color-warning-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-warning)]">
              Low
            </span>
          </div>
          <div className="mt-1.5 text-lg font-semibold tnum text-[var(--color-ink)]">
            {pkr(142)}
          </div>
          <button className="mt-2.5 w-full rounded-lg bg-[var(--color-brand-600)] py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-700)]">
            Top Up Credits
          </button>
        </div>
      </div>
    </div>
  );
}

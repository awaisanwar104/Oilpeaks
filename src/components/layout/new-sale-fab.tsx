"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { canAccess, type Role } from "@/lib/roles";

/** Mobile floating action button → jump straight to a new sale. Hidden on the
 *  POS page itself, on desktop (the sidebar has it), and for roles without POS. */
export function NewSaleFab({ role }: { role: Role }) {
  const pathname = usePathname();
  if (!canAccess(role, "/pos")) return null;
  if (pathname === "/pos" || pathname.startsWith("/pos/")) return null;

  return (
    <Link
      href="/pos"
      aria-label="New sale"
      className="fixed right-4 z-30 flex items-center gap-1.5 rounded-full bg-[var(--color-brand-600)] px-4 py-3 text-[13px] font-semibold text-white shadow-lg transition-transform hover:bg-[var(--color-brand-700)] active:scale-95 lg:hidden"
      style={{ bottom: "calc(var(--bottom-nav-h) + env(safe-area-inset-bottom) + 0.75rem)" }}
    >
      <Plus className="size-5" strokeWidth={2.5} />
      New Sale
    </Link>
  );
}

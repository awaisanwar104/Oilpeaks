"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, Search, Tag, Plus, ChevronDown, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/app/(site)/auth-actions";

function initials(name: string) {
  return (
    name
      .split(" ")
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "SH"
  );
}

export function Topbar({
  title,
  userName,
  onMenu,
}: {
  title: string;
  userName: string;
  onMenu: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  function runSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/vehicles?q=${encodeURIComponent(term)}` : "/vehicles");
  }

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[var(--color-line)] bg-[var(--color-surface)]/90 px-4 backdrop-blur-sm sm:px-6">
      <button
        onClick={onMenu}
        className="grid size-9 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#f1f3f6] lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>

      <h1 className="shrink-0 text-base font-semibold tracking-tight text-[var(--color-ink)] sm:text-[17px]">
        {title}
      </h1>

      <form onSubmit={runSearch} className="relative ml-2 hidden min-w-0 flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search plate (e.g. LEA-2048), mobile, or customer…"
          className="h-10 w-full max-w-md rounded-xl border border-[var(--color-line)] bg-[#fafbfc] pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)] outline-none transition-colors focus:border-[var(--color-brand-300)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-100)]"
        />
      </form>

      <div className="ml-auto flex items-center gap-2">
        <Button variant="secondary" size="md" className="hidden sm:inline-flex">
          <Tag className="size-4" />
          Check Price
        </Button>
        <Link href="/pos">
          <Button size="md">
            <Plus className="size-4" strokeWidth={2.5} />
            <span className="hidden sm:inline">New Invoice</span>
          </Button>
        </Link>

        <div className="relative ml-1" ref={ref}>
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-2 rounded-xl border border-transparent px-1.5 py-1 hover:border-[var(--color-line)] hover:bg-[#fafbfc]"
          >
            <div className="grid size-8 place-items-center rounded-lg bg-[var(--color-brand-100)] text-xs font-semibold text-[var(--color-brand-700)]">
              {initials(userName)}
            </div>
            <div className="hidden max-w-[140px] text-left leading-tight sm:block">
              <div className="truncate text-[13px] font-medium text-[var(--color-ink)]">
                {userName}
              </div>
            </div>
            <ChevronDown className="hidden size-4 text-[var(--color-ink-faint)] sm:block" />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-1.5 w-52 overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] py-1 shadow-lg">
              <div className="border-b border-[var(--color-line)] px-3 py-2">
                <div className="truncate text-[13px] font-semibold text-[var(--color-ink)]">{userName}</div>
                <div className="text-xs text-[var(--color-ink-faint)]">Manager</div>
              </div>
              <Link
                href="/settings"
                onClick={() => setOpen(false)}
                className="block px-3 py-2 text-[13px] text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
              >
                Shop settings
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]"
                >
                  <LogOut className="size-4" /> Log out
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

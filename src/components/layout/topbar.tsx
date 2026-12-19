"use client";

import { Menu, Search, Tag, Plus, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Topbar({
  title,
  onMenu,
}: {
  title: string;
  onMenu: () => void;
}) {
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

      {/* Search */}
      <div className="relative ml-2 hidden min-w-0 flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
        <input
          type="text"
          placeholder="Search plate (e.g. LEA-2048), mobile, or customer…"
          className="h-10 w-full max-w-md rounded-xl border border-[var(--color-line)] bg-[#fafbfc] pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)] outline-none transition-colors focus:border-[var(--color-brand-300)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-100)]"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button variant="secondary" size="md" className="hidden sm:inline-flex">
          <Tag className="size-4" />
          Check Price
        </Button>
        <Button size="md">
          <Plus className="size-4" strokeWidth={2.5} />
          <span className="hidden sm:inline">New Invoice</span>
        </Button>

        <div className="ml-1 flex items-center gap-2 rounded-xl border border-transparent px-1.5 py-1 hover:border-[var(--color-line)] hover:bg-[#fafbfc] cursor-pointer">
          <div className="grid size-8 place-items-center rounded-lg bg-[var(--color-brand-100)] text-xs font-semibold text-[var(--color-brand-700)]">
            MG
          </div>
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-[13px] font-medium text-[var(--color-ink)]">
              Manager
            </div>
          </div>
          <ChevronDown className="hidden size-4 text-[var(--color-ink-faint)] sm:block" />
        </div>
      </div>
    </header>
  );
}

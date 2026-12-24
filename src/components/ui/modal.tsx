"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] shadow-xl",
          className,
        )}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-line)] px-5 py-3.5">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="grid size-7 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] hover:text-[var(--color-ink)]"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--color-line)] px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

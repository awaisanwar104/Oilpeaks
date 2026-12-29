"use client";

import * as React from "react";
import { createPortal } from "react-dom";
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
  // Portal target: render at document.body so the dialog escapes any ancestor
  // that establishes a containing block for fixed elements (e.g. the Topbar's
  // backdrop-blur), which would otherwise clip/mis-position it.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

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

  if (!open || !mounted) return null;

  return createPortal(
    // Bottom sheet on mobile, top-aligned dialog on sm+ (so a tall dialog's
    // header/search never gets pushed above the top of a short window).
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-start sm:p-4">
      <div
        className="backdrop-in absolute inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-2xl border border-[var(--color-line)] bg-[var(--color-surface)] pb-[env(safe-area-inset-bottom)] shadow-xl",
          "[animation:sheet-up_0.26s_cubic-bezier(0.32,0.72,0,1)]",
          "sm:max-h-[calc(100dvh-2rem)] sm:max-w-md sm:rounded-2xl sm:pb-0 sm:[animation:dialog-in_0.18s_ease-out]",
          className,
        )}
      >
        {/* drag handle (mobile only) */}
        <div className="pt-2 sm:hidden" aria-hidden>
          <div className="mx-auto h-1.5 w-10 rounded-full bg-[var(--color-line-strong)]" />
        </div>
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-line)] px-5 py-3.5">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="grid size-7 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] hover:text-[var(--color-ink)] active:scale-90"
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
    </div>,
    document.body,
  );
}

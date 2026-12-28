"use client";

import * as React from "react";
import { Megaphone, X } from "lucide-react";

type Item = { id: string; title: string; body: string; level: string };

const TONE: Record<string, string> = {
  info: "border-[var(--color-brand-300)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)]",
  warning: "border-[var(--color-warning)] bg-[var(--color-warning-soft)] text-[var(--color-warning)]",
  critical: "border-[var(--color-danger)] bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
};

const KEY = "oilpeaks_dismissed_announcements";

function readDismissed(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function AnnouncementsBanner({ items }: { items: Item[] }) {
  const [dismissed, setDismissed] = React.useState<string[]>([]);
  React.useEffect(() => setDismissed(readDismissed()), []);

  function dismiss(id: string) {
    const next = Array.from(new Set([...readDismissed(), id]));
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setDismissed(next);
  }

  const visible = items.filter((a) => !dismissed.includes(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-px">
      {visible.map((a) => (
        <div
          key={a.id}
          className={`flex items-start gap-2.5 border-b px-4 py-2.5 text-[13px] sm:px-6 ${TONE[a.level] ?? TONE.info}`}
        >
          <Megaphone className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="font-semibold">{a.title}</span>
            <span className="ml-2 opacity-90">{a.body}</span>
          </div>
          <button
            onClick={() => dismiss(a.id)}
            title="Dismiss"
            className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

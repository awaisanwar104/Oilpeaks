"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Trash2, Eye, EyeOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import {
  createAnnouncement,
  setAnnouncementActive,
  deleteAnnouncement,
} from "@/app/(admin)/admin/actions";

type Announcement = {
  id: string;
  title: string;
  body: string;
  level: string;
  active: boolean;
  createdBy: string | null;
  createdAt: string;
};

const LEVELS = ["info", "warning", "critical"];
const LEVEL_LABEL: Record<string, string> = { info: "Info", warning: "Warning", critical: "Critical" };
const LEVEL_TONE: Record<string, "positive" | "warning" | "danger"> = {
  info: "positive",
  warning: "warning",
  critical: "danger",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
  });
}

export function AnnouncementsManager({ announcements }: { announcements: Announcement[] }) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [level, setLevel] = React.useState("info");

  function toggle(a: Announcement) {
    start(async () => {
      await setAnnouncementActive(a.id, !a.active);
      router.refresh();
    });
  }
  function remove(a: Announcement) {
    if (!confirm(`Delete "${a.title}"?`)) return;
    start(async () => {
      await deleteAnnouncement(a.id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-ink)]">Broadcast notifications</h1>
        <p className="mt-0.5 text-[13px] text-[var(--color-ink-faint)]">
          Post a message that every shop sees inside the app. Active ones show as a banner for all shops.
        </p>
      </div>

      <Card className="p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--color-ink)]">
          <Megaphone className="size-4 text-[var(--color-brand-600)]" /> New announcement
        </h3>
        {error && <p className="mt-2 text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        <form
          className="mt-3 flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            setSaving(true);
            setError(null);
            const r = await createAnnouncement({
              title: String(fd.get("title") || ""),
              body: String(fd.get("body") || ""),
              level: level as "info" | "warning" | "critical",
            });
            setSaving(false);
            if (r.ok) { form.reset(); setLevel("info"); router.refresh(); }
            else setError(r.error);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <Field label="Title"><Input name="title" required placeholder="e.g. Scheduled maintenance tonight" /></Field>
            <Field label="Level">
              <Select value={level} onChange={(e) => setLevel(e.target.value)}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{LEVEL_LABEL[l]}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Message">
            <Textarea name="body" required rows={3} placeholder="What do you want every shop to know?" />
          </Field>
          <div className="flex justify-end">
            <Button size="sm" type="submit" disabled={saving}>{saving ? "Posting…" : "Post to all shops"}</Button>
          </div>
        </form>
      </Card>

      <Card>
        <div className="border-b border-[var(--color-line)] px-5 py-3">
          <h3 className="text-[14px] font-semibold text-[var(--color-ink)]">All announcements</h3>
        </div>
        {announcements.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-[var(--color-ink-faint)]">None yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {announcements.map((a) => (
              <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold text-[var(--color-ink)]">{a.title}</span>
                    <Badge tone={LEVEL_TONE[a.level] ?? "positive"}>{LEVEL_LABEL[a.level] ?? a.level}</Badge>
                    {a.active ? (
                      <Badge tone="positive">Live</Badge>
                    ) : (
                      <span className="text-[11px] text-[var(--color-ink-faint)]">Hidden</span>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap text-[13px] text-[var(--color-ink-soft)]">{a.body}</p>
                  <p className="mt-1 text-[11px] text-[var(--color-ink-faint)]">
                    {a.createdBy ? `${a.createdBy} · ` : ""}{fmt(a.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    onClick={() => toggle(a)}
                    disabled={pending}
                    title={a.active ? "Hide from shops" : "Show to shops"}
                    className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-soft)] hover:bg-[#eef0f3]"
                  >
                    {a.active ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                  <button
                    onClick={() => remove(a)}
                    disabled={pending}
                    title="Delete"
                    className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

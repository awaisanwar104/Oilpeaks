import { connection } from "next/server";
import {
  Receipt,
  Undo2,
  ShoppingCart,
  Coins,
  Truck,
  UserPlus,
  ShieldCheck,
  UserMinus,
  ScrollText,
  type LucideIcon,
} from "lucide-react";
import { requireManagerPage } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { getAuditLog } from "@/db/queries";

export const instant = false;

type Meta = { label: string; icon: LucideIcon; tone: string };

const META: Record<string, Meta> = {
  "sale.create": { label: "New sale", icon: Receipt, tone: "text-[var(--color-positive)] bg-[var(--color-positive-soft)]" },
  "sale.void": { label: "Sale voided", icon: Undo2, tone: "text-[var(--color-danger)] bg-[var(--color-danger-soft)]" },
  "purchase.create": { label: "Stock purchase", icon: ShoppingCart, tone: "text-[var(--color-brand-700)] bg-[var(--color-brand-50)]" },
  "purchase.void": { label: "Purchase voided", icon: Undo2, tone: "text-[var(--color-danger)] bg-[var(--color-danger-soft)]" },
  "khata.payment": { label: "Khata payment", icon: Coins, tone: "text-[var(--color-positive)] bg-[var(--color-positive-soft)]" },
  "supplier.payment": { label: "Supplier paid", icon: Truck, tone: "text-[var(--color-brand-700)] bg-[var(--color-brand-50)]" },
  "staff.create": { label: "Staff added", icon: UserPlus, tone: "text-[var(--color-brand-700)] bg-[var(--color-brand-50)]" },
  "staff.role": { label: "Role changed", icon: ShieldCheck, tone: "text-[var(--color-warning)] bg-[var(--color-warning-soft)]" },
  "staff.delete": { label: "Staff removed", icon: UserMinus, tone: "text-[var(--color-danger)] bg-[var(--color-danger-soft)]" },
};

function fallbackMeta(action: string): Meta {
  return { label: action, icon: ScrollText, tone: "text-[var(--color-ink-soft)] bg-[#f1f3f6]" };
}

function fmt(d: Date) {
  return d.toLocaleString("en-PK", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
  });
}

export default async function ActivityPage() {
  await connection();
  await requireManagerPage();
  const entries = await getAuditLog(200);

  return (
    <div className="max-w-3xl space-y-5">
      <Card>
        <div className="px-5 pt-4 pb-3">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            <ScrollText className="size-4 text-[var(--color-brand-600)]" /> Activity log
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
            Who did what, newest first — sales, voids, payments and staff changes. Shows the last 200 events.
          </p>
        </div>

        {entries.length === 0 ? (
          <p className="border-t border-[var(--color-line)] px-5 py-10 text-center text-[13px] text-[var(--color-ink-faint)]">
            Nothing logged yet. Activity will appear here as your team uses the app.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)]">
            {entries.map((e) => {
              const m = META[e.action] ?? fallbackMeta(e.action);
              const Icon = m.icon;
              return (
                <li key={e.id} className="flex items-start gap-3 px-5 py-3">
                  <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${m.tone}`}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[13px] font-semibold text-[var(--color-ink)]">{m.label}</span>
                      {e.entity && <span className="text-[13px] text-[var(--color-ink-soft)]">· {e.entity}</span>}
                    </div>
                    {e.detail && <div className="text-xs text-[var(--color-ink-soft)]">{e.detail}</div>}
                    <div className="mt-0.5 text-[11px] text-[var(--color-ink-faint)]">
                      {e.userName ?? "Unknown"} · {fmt(new Date(e.createdAt))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

import { connection } from "next/server";
import Link from "next/link";
import { Store, CheckCircle2, Ban, Users, ArrowRight, Wallet, CalendarClock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";
import { getAdminOverview } from "@/db/admin-queries";
import { num, pkr } from "@/lib/utils";

export const instant = false;

const PLAN_LABEL: Record<string, string> = { free: "Free", basic: "Basic", pro: "Pro" };

export default async function AdminOverviewPage() {
  await connection();
  const o = await getAdminOverview();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-ink)]">Platform overview</h1>
        <p className="mt-0.5 text-[13px] text-[var(--color-ink-faint)]">All shops running on Oilpeaks.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Store} label="Total shops" value={num(o.totalShops)} sub="On the platform" />
        <Stat icon={CheckCircle2} tone="positive" label="Active" value={num(o.active)} sub="Can use the app" />
        <Stat icon={Ban} tone="danger" label="Suspended" value={num(o.suspended)} sub="Locked out" />
        <Stat icon={Users} label="Total users" value={num(o.totalUsers)} sub="Across all shops" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Stat icon={Wallet} tone="positive" label="Revenue this month" value={pkr(o.revenueMonth)} sub="Subscription payments" />
        <Stat icon={CalendarClock} label="Revenue all time" value={pkr(o.revenueAll)} sub="All payments recorded" />
      </div>

      <Card className="px-5 py-4">
        <h3 className="text-[14px] font-semibold tracking-tight text-[var(--color-ink)]">Shops by plan</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {o.byPlan.length === 0 ? (
            <span className="text-[13px] text-[var(--color-ink-faint)]">No shops yet.</span>
          ) : (
            o.byPlan.map((p) => (
              <span
                key={p.plan}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-white px-3 py-1.5 text-[13px]"
              >
                <span className="font-medium text-[var(--color-ink)]">{PLAN_LABEL[p.plan] ?? p.plan}</span>
                <span className="text-[var(--color-ink-faint)]">{num(p.count)}</span>
              </span>
            ))
          )}
        </div>
      </Card>

      <Link
        href="/admin/shops"
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
      >
        Manage shops <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

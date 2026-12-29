import { connection } from "next/server";
import { Store, Users, DatabaseBackup, Info, Download, Droplets } from "lucide-react";
import { requireManagerPage } from "@/lib/auth";
import { ShopProfile } from "@/components/settings/shop-profile";
import { StaffManager } from "@/components/settings/staff-manager";
import { RestoreBackup } from "@/components/settings/restore-backup";
import { Card } from "@/components/ui/card";
import { getShop } from "@/db/queries";

export const instant = false;

const SECTIONS = [
  { id: "profile", label: "Shop profile", icon: Store },
  { id: "staff", label: "Staff & access", icon: Users },
  { id: "data", label: "Data & backup", icon: DatabaseBackup },
  { id: "about", label: "About", icon: Info },
];

export default async function SettingsPage() {
  await connection();
  await requireManagerPage();
  const shop = await getShop();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-ink)]">Settings</h1>
        <p className="mt-0.5 text-sm text-[var(--color-ink-soft)]">
          Manage your shop profile, team, tax &amp; receipts, and your data.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)]">
        {/* Section nav (desktop) */}
        <nav className="hidden lg:block">
          <div className="sticky top-6 space-y-1">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--color-ink-soft)] transition-colors hover:bg-[#f1f3f6] hover:text-[var(--color-ink)]"
              >
                <s.icon className="size-4 text-[var(--color-ink-faint)]" />
                {s.label}
              </a>
            ))}
          </div>
        </nav>

        {/* Sections */}
        <div className="max-w-2xl space-y-5">
          <section id="profile" className="scroll-mt-20">
            <ShopProfile shop={shop} />
          </section>

          <section id="staff" className="scroll-mt-20">
            <StaffManager />
          </section>

          <section id="data" className="scroll-mt-20">
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <DatabaseBackup className="size-4 text-[var(--color-brand-600)]" />
                <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Data &amp; backup</h3>
              </div>
              <p className="mt-1 text-[13px] text-[var(--color-ink-soft)]">
                Download a complete copy of your shop&apos;s data (customers, vehicles, products, sales, khata,
                purchases, suppliers, payments) as one file. Keep it somewhere safe and do it weekly. The file holds
                no passwords.
              </p>
              <a
                href="/api/export/backup"
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                <Download className="size-4" /> Download full backup
              </a>

              <div className="mt-5 border-t border-[var(--color-line)] pt-5">
                <RestoreBackup />
              </div>

              <p className="mt-4 text-xs text-[var(--color-ink-faint)]">
                Automatic daily snapshots are listed under <span className="font-medium">Reports &amp; Export</span>.
              </p>
            </Card>
          </section>

          <section id="about" className="scroll-mt-20">
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--color-brand-600)] text-white">
                  <Droplets className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
                    {shop?.name ?? "Oilpeaks"}
                  </h3>
                  <p className="text-[13px] text-[var(--color-ink-soft)]">Oilpeaks — Auto Service POS</p>
                </div>
              </div>

              <dl className="mt-4 divide-y divide-[var(--color-line)] overflow-hidden rounded-lg border border-[var(--color-line)]">
                <Meta label="Service bays" value={String(shop?.bayCount ?? 3)} />
                <Meta label="Sales tax / GST" value={shop?.taxPercent ? `${shop.taxPercent}%` : "Off"} />
                <Meta label="Currency" value="PKR (Rs)" />
              </dl>

              <p className="mt-4 text-xs text-[var(--color-ink-faint)]">
                Tip: install Oilpeaks as an app from your browser menu (&ldquo;Add to Home Screen&rdquo; / &ldquo;Install&rdquo;)
                to open it full-screen and run it offline for cash sales.
              </p>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-white px-3.5 py-2.5">
      <dt className="text-[13px] text-[var(--color-ink-soft)]">{label}</dt>
      <dd className="text-[13px] font-medium text-[var(--color-ink)]">{value}</dd>
    </div>
  );
}

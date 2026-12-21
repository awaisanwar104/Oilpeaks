import { connection } from "next/server";
import { Store, Phone, MessageSquare, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getShop } from "@/db/queries";
import { pkr } from "@/lib/utils";

export const instant = false;

function Row({ icon: Icon, label, value }: { icon: typeof Store; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--color-line)] px-5 py-3.5 last:border-0">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
          <Icon className="size-[18px]" />
        </span>
        <span className="text-[13px] font-medium text-[var(--color-ink-soft)]">{label}</span>
      </div>
      <span className="text-[13px] font-medium text-[var(--color-ink)]">{value}</span>
    </div>
  );
}

export default async function SettingsPage() {
  await connection();
  const shop = await getShop();

  return (
    <div className="max-w-2xl space-y-5">
      <Card>
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Shop profile</h3>
          <Badge tone="brand">Oilpeaks</Badge>
        </div>
        <div className="border-t border-[var(--color-line)]">
          <Row icon={Store} label="Shop name" value={shop?.name ?? "—"} />
          <Row icon={Phone} label="Phone" value={shop?.phone ?? "—"} />
          <Row icon={User} label="Signed in as" value="Manager" />
          <Row
            icon={MessageSquare}
            label="Messaging credits"
            value={
              <span className="inline-flex items-center gap-2">
                {pkr(shop?.messagingCredits ?? 0)}
                <Badge tone="warning">Low</Badge>
              </span>
            }
          />
        </div>
      </Card>

      <p className="px-1 text-xs text-[var(--color-ink-faint)]">
        Editable settings (users &amp; roles, tax, invoice templates, WhatsApp
        automation) come next.
      </p>
    </div>
  );
}

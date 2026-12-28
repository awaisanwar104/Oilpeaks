import { connection } from "next/server";
import { requireManagerPage } from "@/lib/auth";
import { ShopProfile } from "@/components/settings/shop-profile";
import { StaffManager } from "@/components/settings/staff-manager";
import { getShop } from "@/db/queries";

export const instant = false;

export default async function SettingsPage() {
  await connection();
  await requireManagerPage();
  const shop = await getShop();

  return (
    <div className="max-w-2xl space-y-5">
      <ShopProfile shop={shop} />

      <StaffManager />

      <p className="px-1 text-xs text-[var(--color-ink-faint)]">
        More settings (tax, invoice templates, WhatsApp automation) come next.
      </p>
    </div>
  );
}

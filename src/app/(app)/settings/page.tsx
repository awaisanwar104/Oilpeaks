import { connection } from "next/server";
import { ShopProfile } from "@/components/settings/shop-profile";
import { getShop } from "@/db/queries";

export const instant = false;

export default async function SettingsPage() {
  await connection();
  const shop = await getShop();

  return (
    <div className="max-w-2xl space-y-5">
      <ShopProfile shop={shop} />

      <p className="px-1 text-xs text-[var(--color-ink-faint)]">
        More settings (users &amp; roles, tax, invoice templates, WhatsApp
        automation) come next.
      </p>
    </div>
  );
}

import { Ban } from "lucide-react";
import { LogoutButton } from "@/components/layout/logout-button";

/* Shown in place of the whole app when the platform owner has suspended a shop
   (e.g. unpaid subscription). Read-only: there's nothing the shop can do here. */
export function ShopSuspended() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--color-canvas)] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-line)] bg-white p-7 text-center shadow-sm">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-[var(--color-danger-soft)]">
          <Ban className="size-6 text-[var(--color-danger)]" />
        </div>
        <h1 className="mt-4 text-lg font-semibold tracking-tight text-[var(--color-ink)]">Account paused</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-ink-soft)]">
          Your Oilpeaks account has been paused. Your data is safe and nothing has been deleted. Please contact
          Oilpeaks support to reactivate your shop.
        </p>
        <div className="mt-5">
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}

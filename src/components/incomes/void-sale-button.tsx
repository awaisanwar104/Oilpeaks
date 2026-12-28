"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import { voidInvoice } from "@/app/(app)/pos/actions";

/** Void (return) a sale from the Incomes list: confirms, reverses stock + khata
 *  on the server, then refreshes so the row drops out of the list and totals. */
export function VoidSaleButton({
  invoiceId,
  number,
  className,
  iconOnly,
}: {
  invoiceId: string;
  number: string;
  className?: string;
  iconOnly?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      title="Void / return this sale"
      onClick={() => {
        if (!confirm(`Void sale ${number}? Stock will be returned and any khata reversed. This can't be undone.`)) return;
        start(async () => {
          const res = await voidInvoice(invoiceId);
          if (!res.ok) {
            alert(res.error ?? "Failed to void sale");
            return;
          }
          router.refresh();
        });
      }}
      className={
        className ??
        "inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] disabled:opacity-40"
      }
    >
      <Undo2 className={iconOnly ? "size-4" : "size-3.5"} />
      {!iconOnly && <span>{pending ? "…" : "Void"}</span>}
    </button>
  );
}

import { RefreshCw, ShoppingCart, PackageCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export type LowStockRow = {
  id: string;
  name: string;
  pack: string | null;
  stock: number;
  minStock: number;
};

export function LowStockWatch({ items }: { items: LowStockRow[] }) {
  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Low Stock Watch
        </h3>
        {items.length > 0 ? (
          <Badge tone="danger">{items.length} items</Badge>
        ) : (
          <Badge tone="positive">All good</Badge>
        )}
      </div>

      {items.length === 0 ? (
        <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-10 text-center">
          <PackageCheck className="size-7 text-[var(--color-positive)]" />
          <p className="text-sm text-[var(--color-ink-soft)]">
            Every product is above its minimum
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)]">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 px-5 py-3"
            >
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium text-[var(--color-ink)]">
                  {item.name}
                </div>
                <div className="text-xs text-[var(--color-ink-faint)]">
                  {item.pack ? `${item.pack} · ` : ""}Min {item.minStock}
                </div>
              </div>
              <span className="shrink-0 rounded-md bg-[var(--color-danger-soft)] px-2 py-1 text-xs font-semibold tnum text-[var(--color-danger)]">
                {item.stock} left
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 px-5 py-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-faint)]">
          <RefreshCw className="size-3.5" />
          Auto-updated on invoice
        </span>
        <button className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brand-600)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-brand-700)]">
          <ShoppingCart className="size-3.5" /> Create PO
        </button>
      </div>
    </Card>
  );
}

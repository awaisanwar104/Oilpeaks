import { connection } from "next/server";
import { Package, AlertTriangle, Boxes, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { getProducts } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

const kindLabel: Record<string, string> = {
  oil: "Engine Oil",
  filter: "Filter",
  service: "Service",
  wash: "Wash",
  accessory: "Accessory",
};

export default async function ProductsPage() {
  await connection();
  const products = await getProducts();

  const physical = products.filter((p) => !p.isService);
  const lowStock = physical.filter((p) => p.stock < p.minStock);
  const stockValue = physical.reduce((s, p) => s + p.cost * p.stock, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Package} label="Products" value={num(products.length)} sub="SKUs incl. services" />
        <Stat icon={Boxes} label="Stocked items" value={num(physical.length)} sub="Physical products" />
        <Stat icon={AlertTriangle} tone={lowStock.length ? "danger" : "positive"} label="Low stock" value={num(lowStock.length)} sub="Below minimum" />
        <Stat icon={Wallet} label="Stock value" value={pkr(stockValue)} sub="At cost price" />
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            Products &amp; Stock
          </h3>
          <Badge tone="neutral">{products.length} items</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                <th className="px-5 py-2.5 font-medium">Product</th>
                <th className="px-3 py-2.5 font-medium">Category</th>
                <th className="px-3 py-2.5 text-right font-medium">Price</th>
                <th className="px-3 py-2.5 text-right font-medium">Cost</th>
                <th className="px-5 py-2.5 text-right font-medium">Stock</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const low = !p.isService && p.stock < p.minStock;
                return (
                  <tr key={p.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                    <td className="px-5 py-3">
                      <div className="text-[13px] font-medium text-[var(--color-ink)]">{p.name}</div>
                      {p.pack && <div className="text-xs text-[var(--color-ink-faint)]">{p.pack}</div>}
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={p.isService ? "brand" : "neutral"}>{kindLabel[p.kind] ?? p.kind}</Badge>
                    </td>
                    <td className="px-3 py-3 text-right text-[13px] font-medium tnum text-[var(--color-ink)]">{pkr(p.price)}</td>
                    <td className="px-3 py-3 text-right text-[13px] tnum text-[var(--color-ink-faint)]">{p.cost ? pkr(p.cost) : "—"}</td>
                    <td className="px-5 py-3 text-right">
                      {p.isService ? (
                        <span className="text-xs text-[var(--color-ink-faint)]">—</span>
                      ) : low ? (
                        <span className="rounded-md bg-[var(--color-danger-soft)] px-2 py-1 text-xs font-semibold tnum text-[var(--color-danger)]">
                          {p.stock} / {p.minStock}
                        </span>
                      ) : (
                        <span className="text-[13px] font-medium tnum text-[var(--color-ink)]">{p.stock}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

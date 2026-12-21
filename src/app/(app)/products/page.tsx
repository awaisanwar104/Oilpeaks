import { connection } from "next/server";
import { Package, AlertTriangle, Boxes, Wallet } from "lucide-react";
import { Stat } from "@/components/ui/stat";
import { ProductsManager } from "@/components/products/products-manager";
import { getProducts, getCategories, getBrands } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

export default async function ProductsPage() {
  await connection();
  const [products, categories, brands] = await Promise.all([
    getProducts(),
    getCategories(),
    getBrands(),
  ]);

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

      <ProductsManager products={products} categories={categories} brands={brands} />
    </div>
  );
}

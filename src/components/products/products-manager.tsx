"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, PackagePlus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select } from "@/components/ui/field";
import { pkr } from "@/lib/utils";
import type { Product } from "@/db/schema";
import { saveProduct, adjustStock, deleteProduct } from "@/app/(app)/products/actions";

const kindLabel: Record<string, string> = {
  oil: "Engine Oil",
  filter: "Filter",
  service: "Service",
  wash: "Wash",
  accessory: "Accessory",
};
const KINDS = ["oil", "filter", "accessory", "service", "wash"];

export function ProductsManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<Product | "new" | null>(null);
  const [restocking, setRestocking] = React.useState<Product | null>(null);
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function refresh() {
    router.refresh();
  }

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Products &amp; Stock
        </h3>
        <div className="flex items-center gap-2">
          <Badge tone="neutral">{products.length} items</Badge>
          <Button size="sm" onClick={() => { setError(null); setEditing("new"); }}>
            <Plus className="size-4" /> Add product
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left">
          <thead>
            <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
              <th className="px-5 py-2.5 font-medium">Product</th>
              <th className="px-3 py-2.5 font-medium">Category</th>
              <th className="px-3 py-2.5 text-right font-medium">Price</th>
              <th className="px-3 py-2.5 text-right font-medium">Cost</th>
              <th className="px-3 py-2.5 text-right font-medium">Stock</th>
              <th className="px-5 py-2.5 text-right font-medium">Actions</th>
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
                  <td className="px-3 py-3 text-right">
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
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {!p.isService && (
                        <IconBtn title="Restock" onClick={() => { setError(null); setRestocking(p); }}>
                          <PackagePlus className="size-4" />
                        </IconBtn>
                      )}
                      <IconBtn title="Edit" onClick={() => { setError(null); setEditing(p); }}>
                        <Pencil className="size-4" />
                      </IconBtn>
                      <IconBtn
                        title="Delete"
                        danger
                        onClick={() => {
                          if (!confirm(`Delete "${p.name}"?`)) return;
                          start(async () => {
                            const r = await deleteProduct(p.id);
                            if (!r.ok) alert(r.error);
                            else refresh();
                          });
                        }}
                      >
                        <Trash2 className="size-4" />
                      </IconBtn>
                    </div>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-[var(--color-ink-soft)]">
                  No products yet. Click <span className="font-medium">Add product</span> to start.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit modal */}
      <ProductForm
        key={editing === "new" ? "new" : editing?.id ?? "closed"}
        product={editing === "new" ? null : editing}
        open={editing !== null}
        pending={pending}
        error={error}
        onClose={() => setEditing(null)}
        onSubmit={(input) =>
          start(async () => {
            const r = await saveProduct(input);
            if (!r.ok) setError(r.error ?? "Failed");
            else { setEditing(null); refresh(); }
          })
        }
      />

      {/* Restock modal */}
      <RestockForm
        key={restocking?.id ?? "restock-closed"}
        product={restocking}
        open={restocking !== null}
        pending={pending}
        error={error}
        onClose={() => setRestocking(null)}
        onSubmit={(delta) =>
          start(async () => {
            const r = await adjustStock(restocking!.id, delta);
            if (!r.ok) setError(r.error ?? "Failed");
            else { setRestocking(null); refresh(); }
          })
        }
      />
    </Card>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={
        "grid size-8 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] " +
        (danger ? "hover:text-[var(--color-danger)]" : "hover:text-[var(--color-ink)]")
      }
    >
      {children}
    </button>
  );
}

function ProductForm({
  product,
  open,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  product: Product | null;
  open: boolean;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (input: {
    id?: string;
    name: string;
    pack: string | null;
    kind: string;
    price: number;
    cost: number;
    stock: number;
    minStock: number;
  }) => void;
}) {
  const [kind, setKind] = React.useState(product?.kind ?? "oil");
  const isService = ["service", "wash"].includes(kind);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? "Edit product" : "Add product"}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="product-form" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <form
        id="product-form"
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          onSubmit({
            id: product?.id,
            name: String(fd.get("name") || ""),
            pack: String(fd.get("pack") || "") || null,
            kind: String(fd.get("kind") || "oil"),
            price: Number(fd.get("price") || 0),
            cost: Number(fd.get("cost") || 0),
            stock: Number(fd.get("stock") || 0),
            minStock: Number(fd.get("minStock") || 0),
          });
        }}
      >
        <Field label="Name">
          <Input name="name" defaultValue={product?.name ?? ""} required autoFocus placeholder="Shell Helix Ultra 5W-30" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <Select name="kind" defaultValue={product?.kind ?? "oil"} onChange={(e) => setKind(e.target.value)}>
              {KINDS.map((k) => (
                <option key={k} value={k}>{kindLabel[k]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Pack / size">
            <Input name="pack" defaultValue={product?.pack ?? ""} placeholder="4L" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sale price (PKR)">
            <Input name="price" type="number" min={0} step="1" defaultValue={product?.price ?? ""} required />
          </Field>
          <Field label="Cost (PKR)">
            <Input name="cost" type="number" min={0} step="1" defaultValue={product?.cost ?? ""} disabled={isService} />
          </Field>
        </div>
        {!isService && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Stock on hand">
              <Input name="stock" type="number" min={0} step="1" defaultValue={product?.stock ?? 0} />
            </Field>
            <Field label="Low-stock alert at">
              <Input name="minStock" type="number" min={0} step="1" defaultValue={product?.minStock ?? 0} />
            </Field>
          </div>
        )}
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </form>
    </Modal>
  );
}

function RestockForm({
  product,
  open,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  product: Product | null;
  open: boolean;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (delta: number) => void;
}) {
  const [qty, setQty] = React.useState(1);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Restock — ${product?.name ?? ""}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button size="sm" disabled={pending} onClick={() => onSubmit(qty)}>
            {pending ? "Updating…" : qty >= 0 ? `Add ${qty}` : `Remove ${-qty}`}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-[13px] text-[var(--color-ink-soft)]">
          Current stock: <span className="font-semibold text-[var(--color-ink)]">{product?.stock ?? 0}</span>.
          Enter how many to add (use a negative number to remove).
        </p>
        <Field label="Quantity change">
          <Input
            type="number"
            step="1"
            value={qty}
            onChange={(e) => setQty(Math.trunc(Number(e.target.value) || 0))}
            autoFocus
          />
        </Field>
        <p className="text-[13px] text-[var(--color-ink-soft)]">
          New stock will be{" "}
          <span className="font-semibold text-[var(--color-ink)]">
            {Math.max(0, (product?.stock ?? 0) + qty)}
          </span>.
        </p>
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </div>
    </Modal>
  );
}

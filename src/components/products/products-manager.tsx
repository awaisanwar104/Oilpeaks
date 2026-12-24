"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, PackagePlus, Upload, Tags, Download, Search, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select } from "@/components/ui/field";
import { pkr } from "@/lib/utils";
import { parseCsv, productTemplateCsv } from "@/lib/csv";
import type { Product, Category, Brand } from "@/db/schema";
import {
  saveProduct,
  adjustStock,
  deleteProduct,
  createCategory,
  deleteCategory,
  createBrand,
  deleteBrand,
  importProducts,
  type ImportRow,
} from "@/app/(app)/products/actions";

type Cat = { id: string; name: string; isService: boolean };
type Br = { id: string; name: string };
const NEW = "__new__";
const PER_PAGE = 15;

export function ProductsManager({
  products,
  categories,
  brands,
}: {
  products: Product[];
  categories: Category[];
  brands: Brand[];
}) {
  const router = useRouter();
  const [cats, setCats] = React.useState<Cat[]>(categories);
  const [brs, setBrs] = React.useState<Br[]>(brands);
  React.useEffect(() => setCats(categories), [categories]);
  React.useEffect(() => setBrs(brands), [brands]);

  const [editing, setEditing] = React.useState<Product | "new" | null>(null);
  const [restocking, setRestocking] = React.useState<Product | null>(null);
  const [managing, setManaging] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const catName = React.useMemo(() => new Map(cats.map((c) => [c.id, c.name])), [cats]);
  const brandName = React.useMemo(() => new Map(brs.map((b) => [b.id, b.name])), [brs]);

  // Search + pagination (client side)
  const [query, setQuery] = React.useState("");
  const [page, setPage] = React.useState(1);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const cat = (p.categoryId && catName.get(p.categoryId)) || "";
      const brand = (p.brandId && brandName.get(p.brandId)) || "";
      return (
        p.name.toLowerCase().includes(q) ||
        (p.pack ?? "").toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        brand.toLowerCase().includes(q)
      );
    });
  }, [products, query, catName, brandName]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  // Keep the current page in range as the list/filter changes.
  React.useEffect(() => { setPage(1); }, [query]);
  React.useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  const current = Math.min(page, pageCount);
  const paged = React.useMemo(
    () => filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE),
    [filtered, current],
  );
  const firstShown = filtered.length === 0 ? 0 : (current - 1) * PER_PAGE + 1;
  const lastShown = Math.min(current * PER_PAGE, filtered.length);

  function refresh() {
    router.refresh();
  }

  async function addCategory(name: string, isService = false): Promise<string | null> {
    const r = await createCategory(name, isService);
    if (r.ok && r.id) {
      setCats((prev) => (prev.some((c) => c.id === r.id) ? prev : [...prev, { id: r.id!, name: name.trim(), isService }]));
      return r.id;
    }
    setError(r.error ?? "Failed");
    return null;
  }
  async function addBrand(name: string): Promise<string | null> {
    const r = await createBrand(name);
    if (r.ok && r.id) {
      setBrs((prev) => (prev.some((b) => b.id === r.id) ? prev : [...prev, { id: r.id!, name: name.trim() }]));
      return r.id;
    }
    setError(r.error ?? "Failed");
    return null;
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
          Products &amp; Stock
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{products.length} items</Badge>
          <Button variant="secondary" size="sm" onClick={() => { setError(null); setManaging(true); }}>
            <Tags className="size-4" /> Categories
          </Button>
          <Button variant="secondary" size="sm" onClick={() => { setError(null); setImporting(true); }}>
            <Upload className="size-4" /> Import CSV
          </Button>
          <Button size="sm" onClick={() => { setError(null); setEditing("new"); }}>
            <Plus className="size-4" /> Add product
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="px-5 pb-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, category or brand…"
            className="h-9 w-full rounded-lg border border-[var(--color-line)] bg-white pl-9 pr-9 text-[13px] text-[var(--color-ink)] outline-none placeholder:text-[var(--color-ink-faint)] focus:border-[var(--color-brand-600)] focus:ring-2 focus:ring-[var(--color-brand-600)]/15"
          />
          {query && (
            <button
              title="Clear"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] hover:text-[var(--color-ink)]"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile: stacked cards */}
      <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)] sm:hidden">
        {filtered.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-[var(--color-ink-soft)]">
            {products.length === 0
              ? "No products yet. Add product or Import CSV to start."
              : `No products match “${query}”.`}
          </p>
        )}
        {paged.map((p) => {
          const low = !p.isService && p.stock < p.minStock;
          return (
            <div key={p.id} className="px-5 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--color-ink)]">{p.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-ink-faint)]">
                    <Badge tone={p.isService ? "brand" : "neutral"}>
                      {(p.categoryId && catName.get(p.categoryId)) || "—"}
                    </Badge>
                    {p.pack && <span>{p.pack}</span>}
                    {(p.brandId && brandName.get(p.brandId)) && <span>· {brandName.get(p.brandId)}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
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
              </div>
              <div className="mt-2 flex items-center gap-4 text-[13px]">
                <span className="font-semibold tnum text-[var(--color-ink)]">{pkr(p.price)}</span>
                {!p.isService && (
                  low ? (
                    <span className="rounded-md bg-[var(--color-danger-soft)] px-2 py-0.5 text-xs font-semibold tnum text-[var(--color-danger)]">
                      Stock {p.stock} / {p.minStock}
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--color-ink-faint)]">Stock: <span className="font-medium tnum text-[var(--color-ink-soft)]">{p.stock}</span></span>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[820px] text-left">
          <thead>
            <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
              <th className="px-5 py-2.5 font-medium">Product</th>
              <th className="px-3 py-2.5 font-medium">Category</th>
              <th className="px-3 py-2.5 font-medium">Brand</th>
              <th className="px-3 py-2.5 text-right font-medium">Price</th>
              <th className="px-3 py-2.5 text-right font-medium">Cost</th>
              <th className="px-3 py-2.5 text-right font-medium">Stock</th>
              <th className="px-5 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((p) => {
              const low = !p.isService && p.stock < p.minStock;
              return (
                <tr key={p.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                  <td className="px-5 py-3">
                    <div className="text-[13px] font-medium text-[var(--color-ink)]">{p.name}</div>
                    {p.pack && <div className="text-xs text-[var(--color-ink-faint)]">{p.pack}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone={p.isService ? "brand" : "neutral"}>
                      {(p.categoryId && catName.get(p.categoryId)) || "—"}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">
                    {(p.brandId && brandName.get(p.brandId)) || "—"}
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
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-sm text-[var(--color-ink-soft)]">
                  {products.length === 0 ? (
                    <>No products yet. <span className="font-medium">Add product</span> or <span className="font-medium">Import CSV</span> to start.</>
                  ) : (
                    <>No products match “{query}”. <button onClick={() => setQuery("")} className="font-medium text-[var(--color-brand-600)] hover:underline">Clear search</button></>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[13px] text-[var(--color-ink-soft)]">
          <span>
            Showing <span className="font-medium text-[var(--color-ink)]">{firstShown}–{lastShown}</span> of{" "}
            <span className="font-medium text-[var(--color-ink)]">{filtered.length}</span>
            {query && <> for “{query}”</>}
          </span>
          {pageCount > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={current <= 1}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--color-line)] px-2.5 text-[13px] font-medium text-[var(--color-ink-soft)] enabled:hover:bg-[#f1f3f6] disabled:opacity-40"
              >
                <ChevronLeft className="size-4" /> Prev
              </button>
              <span className="px-2 tnum">Page {current} / {pageCount}</span>
              <button
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                disabled={current >= pageCount}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--color-line)] px-2.5 text-[13px] font-medium text-[var(--color-ink-soft)] enabled:hover:bg-[#f1f3f6] disabled:opacity-40"
              >
                Next <ChevronRight className="size-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit modal */}
      <ProductForm
        key={editing === "new" ? "new" : editing?.id ?? "closed"}
        product={editing === "new" ? null : editing}
        open={editing !== null}
        pending={pending}
        error={error}
        cats={cats}
        brands={brs}
        onAddCategory={addCategory}
        onAddBrand={addBrand}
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

      {/* Manage categories & brands */}
      <ManageModal
        open={managing}
        cats={cats}
        brands={brs}
        pending={pending}
        error={error}
        onClose={() => { setManaging(false); setError(null); }}
        onAddCategory={(name, isService) => start(async () => { await addCategory(name, isService); refresh(); })}
        onDeleteCategory={(id) => start(async () => {
          const r = await deleteCategory(id);
          if (!r.ok) setError(r.error ?? "Failed");
          else { setCats((p) => p.filter((c) => c.id !== id)); refresh(); }
        })}
        onAddBrand={(name) => start(async () => { await addBrand(name); refresh(); })}
        onDeleteBrand={(id) => start(async () => {
          const r = await deleteBrand(id);
          if (!r.ok) setError(r.error ?? "Failed");
          else { setBrs((p) => p.filter((b) => b.id !== id)); refresh(); }
        })}
      />

      {/* CSV import */}
      <ImportModal
        open={importing}
        pending={pending}
        onClose={() => setImporting(false)}
        onImport={(rows, done) =>
          start(async () => {
            const r = await importProducts(rows);
            done(r);
            if (r.ok) refresh();
          })
        }
      />
    </Card>
  );
}

function IconBtn({ children, onClick, title, danger }: {
  children: React.ReactNode; onClick: () => void; title: string; danger?: boolean;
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
  product, open, pending, error, cats, brands, onAddCategory, onAddBrand, onClose, onSubmit,
}: {
  product: Product | null;
  open: boolean;
  pending: boolean;
  error: string | null;
  cats: Cat[];
  brands: Br[];
  onAddCategory: (name: string, isService?: boolean) => Promise<string | null>;
  onAddBrand: (name: string) => Promise<string | null>;
  onClose: () => void;
  onSubmit: (input: {
    id?: string; name: string; pack: string | null;
    categoryId: string | null; brandId: string | null;
    price: number; cost: number; stock: number; minStock: number;
  }) => void;
}) {
  const [categoryId, setCategoryId] = React.useState<string>(product?.categoryId ?? "");
  const [brandId, setBrandId] = React.useState<string>(product?.brandId ?? "");
  const selectedCat = cats.find((c) => c.id === categoryId);
  const isService = selectedCat?.isService ?? false;

  async function onCatChange(v: string) {
    if (v === NEW) {
      const name = window.prompt("New category name (e.g. Tyres, Battery)")?.trim();
      if (!name) return;
      const id = await onAddCategory(name, false);
      if (id) setCategoryId(id);
      return;
    }
    setCategoryId(v);
  }
  async function onBrandChange(v: string) {
    if (v === NEW) {
      const name = window.prompt("New brand name (e.g. Shell, Suzuki)")?.trim();
      if (!name) return;
      const id = await onAddBrand(name);
      if (id) setBrandId(id);
      return;
    }
    setBrandId(v);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? "Edit product" : "Add product"}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={pending}>Cancel</Button>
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
            categoryId: categoryId || null,
            brandId: brandId || null,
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
            <Select value={categoryId} onChange={(e) => onCatChange(e.target.value)}>
              <option value="">— none —</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.isService ? " (service)" : ""}</option>
              ))}
              <option value={NEW}>➕ New category…</option>
            </Select>
          </Field>
          <Field label="Brand">
            <Select value={brandId} onChange={(e) => onBrandChange(e.target.value)}>
              <option value="">— none —</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
              <option value={NEW}>➕ New brand…</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pack / size">
            <Input name="pack" defaultValue={product?.pack ?? ""} placeholder="4L" />
          </Field>
          <Field label="Sale price (PKR)">
            <Input name="price" type="number" min={0} step="1" defaultValue={product?.price ?? ""} required />
          </Field>
        </div>
        {!isService && (
          <div className="grid grid-cols-3 gap-3">
            <Field label="Cost (PKR)">
              <Input name="cost" type="number" min={0} step="1" defaultValue={product?.cost ?? ""} />
            </Field>
            <Field label="Stock">
              <Input name="stock" type="number" min={0} step="1" defaultValue={product?.stock ?? 0} />
            </Field>
            <Field label="Alert at">
              <Input name="minStock" type="number" min={0} step="1" defaultValue={product?.minStock ?? 0} />
            </Field>
          </div>
        )}
        {isService && (
          <p className="text-xs text-[var(--color-ink-faint)]">
            This is a service category — no cost or stock tracked.
          </p>
        )}
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </form>
    </Modal>
  );
}

function RestockForm({
  product, open, pending, error, onClose, onSubmit,
}: {
  product: Product | null; open: boolean; pending: boolean; error: string | null;
  onClose: () => void; onSubmit: (delta: number) => void;
}) {
  const [qty, setQty] = React.useState(1);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Restock — ${product?.name ?? ""}`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={pending}>Cancel</Button>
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
          <Input type="number" step="1" value={qty}
            onChange={(e) => setQty(Math.trunc(Number(e.target.value) || 0))} autoFocus />
        </Field>
        <p className="text-[13px] text-[var(--color-ink-soft)]">
          New stock will be{" "}
          <span className="font-semibold text-[var(--color-ink)]">{Math.max(0, (product?.stock ?? 0) + qty)}</span>.
        </p>
        {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
      </div>
    </Modal>
  );
}

function ManageModal({
  open, cats, brands, pending, error, onClose,
  onAddCategory, onDeleteCategory, onAddBrand, onDeleteBrand,
}: {
  open: boolean; cats: Cat[]; brands: Br[]; pending: boolean; error: string | null;
  onClose: () => void;
  onAddCategory: (name: string, isService: boolean) => void;
  onDeleteCategory: (id: string) => void;
  onAddBrand: (name: string) => void;
  onDeleteBrand: (id: string) => void;
}) {
  const [catName, setCatName] = React.useState("");
  const [catSvc, setCatSvc] = React.useState(false);
  const [brandName, setBrandName] = React.useState("");

  return (
    <Modal open={open} onClose={onClose} title="Categories & brands" className="max-w-lg">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <section>
          <h4 className="mb-2 text-[13px] font-semibold text-[var(--color-ink)]">Categories</h4>
          <ul className="mb-3 max-h-56 space-y-1 overflow-y-auto">
            {cats.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[13px] hover:bg-[#f7f8fa]">
                <span className="text-[var(--color-ink)]">{c.name}{c.isService && <span className="ml-1 text-xs text-[var(--color-ink-faint)]">(service)</span>}</span>
                <IconBtn title="Delete" danger onClick={() => onDeleteCategory(c.id)}><Trash2 className="size-3.5" /></IconBtn>
              </li>
            ))}
            {cats.length === 0 && <li className="px-2 text-xs text-[var(--color-ink-faint)]">None yet.</li>}
          </ul>
          <div className="flex flex-col gap-2">
            <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="New category" />
            <label className="flex items-center gap-2 text-xs text-[var(--color-ink-soft)]">
              <input type="checkbox" checked={catSvc} onChange={(e) => setCatSvc(e.target.checked)} />
              It&apos;s a service (no stock/cost)
            </label>
            <Button size="sm" variant="secondary" disabled={pending || !catName.trim()}
              onClick={() => { onAddCategory(catName.trim(), catSvc); setCatName(""); setCatSvc(false); }}>
              <Plus className="size-4" /> Add category
            </Button>
          </div>
        </section>

        <section>
          <h4 className="mb-2 text-[13px] font-semibold text-[var(--color-ink)]">Brands</h4>
          <ul className="mb-3 max-h-56 space-y-1 overflow-y-auto">
            {brands.map((b) => (
              <li key={b.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[13px] hover:bg-[#f7f8fa]">
                <span className="text-[var(--color-ink)]">{b.name}</span>
                <IconBtn title="Delete" danger onClick={() => onDeleteBrand(b.id)}><Trash2 className="size-3.5" /></IconBtn>
              </li>
            ))}
            {brands.length === 0 && <li className="px-2 text-xs text-[var(--color-ink-faint)]">None yet.</li>}
          </ul>
          <div className="flex flex-col gap-2">
            <Input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="New brand" />
            <Button size="sm" variant="secondary" disabled={pending || !brandName.trim()}
              onClick={() => { onAddBrand(brandName.trim()); setBrandName(""); }}>
              <Plus className="size-4" /> Add brand
            </Button>
          </div>
        </section>
      </div>
      {error && <p className="mt-3 text-xs font-medium text-[var(--color-danger)]">{error}</p>}
    </Modal>
  );
}

/* ---------------- CSV import ---------------- */

function normHeader(h: string) {
  return h.trim().toLowerCase().replace(/[\s_-]+/g, "");
}
const HEADER_ALIASES: Record<string, keyof ImportRow> = {
  name: "name", product: "name", item: "name", title: "name",
  category: "category", cat: "category", type: "category",
  brand: "brand", company: "brand", make: "brand",
  pack: "pack", size: "pack", packsize: "pack",
  price: "price", saleprice: "price", mrp: "price", rate: "price",
  cost: "cost", costprice: "cost", purchase: "cost", purchaseprice: "cost",
  stock: "stock", qty: "stock", quantity: "stock", onhand: "stock",
  minstock: "minStock", min: "minStock", reorder: "minStock", reorderlevel: "minStock", alert: "minStock",
};

function rowsFromCsv(text: string): { rows: ImportRow[]; skipped: number; headers: string[] } {
  const table = parseCsv(text);
  if (table.length === 0) return { rows: [], skipped: 0, headers: [] };
  const header = table[0].map(normHeader);
  const map = header.map((h) => HEADER_ALIASES[h]);
  const headers = table[0].map((h) => h.trim());
  const rows: ImportRow[] = [];
  let skipped = 0;
  for (let i = 1; i < table.length; i++) {
    const r = table[i];
    const obj: ImportRow = { name: "", category: "", brand: "", pack: "", price: 0, cost: 0, stock: 0, minStock: 0 };
    r.forEach((val, idx) => {
      const key = map[idx];
      if (!key) return;
      const v = (val ?? "").trim();
      if (key === "price" || key === "cost" || key === "stock" || key === "minStock") {
        obj[key] = Number(v.replace(/[^0-9.-]/g, "")) || 0;
      } else {
        obj[key] = v;
      }
    });
    if (!obj.name) { skipped++; continue; }
    rows.push(obj);
  }
  return { rows, skipped, headers };
}

function ImportModal({
  open, pending, onClose, onImport,
}: {
  open: boolean; pending: boolean; onClose: () => void;
  onImport: (rows: ImportRow[], done: (r: { ok: boolean; error?: string; inserted?: number; updated?: number; categoriesCreated?: number; brandsCreated?: number }) => void) => void;
}) {
  const [parsed, setParsed] = React.useState<{ rows: ImportRow[]; skipped: number } | null>(null);
  const [fileName, setFileName] = React.useState("");
  const [result, setResult] = React.useState<{ ok: boolean; error?: string; inserted?: number; updated?: number; categoriesCreated?: number; brandsCreated?: number } | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) { setParsed(null); setFileName(""); setResult(null); }
  }, [open]);

  function onFile(f: File) {
    setResult(null);
    setFileName(f.name);
    const reader = new FileReader();
    reader.onload = () => {
      const { rows, skipped } = rowsFromCsv(String(reader.result || ""));
      setParsed({ rows, skipped });
    };
    reader.readAsText(f);
  }

  function downloadTemplate() {
    const blob = new Blob([productTemplateCsv()], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "oilpeaks-products-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const preview = parsed?.rows.slice(0, 8) ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import products from CSV"
      className="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={pending}>Close</Button>
          <Button size="sm" disabled={pending || !parsed || parsed.rows.length === 0}
            onClick={() => parsed && onImport(parsed.rows, setResult)}>
            {pending ? "Importing…" : `Import ${parsed?.rows.length ?? 0} products`}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
            <Upload className="size-4" /> Choose CSV file
          </Button>
          <button onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-brand-600)] hover:text-[var(--color-brand-700)]">
            <Download className="size-4" /> Download template
          </button>
          {fileName && <span className="text-xs text-[var(--color-ink-faint)]">{fileName}</span>}
          <input ref={inputRef} type="file" accept=".csv,text/csv" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
        </div>

        <p className="text-xs text-[var(--color-ink-faint)]">
          Columns: <code>name, category, brand, pack, price, cost, stock, min_stock</code>. Only <b>name</b> is required.
          New categories and brands are created automatically. A product whose name already exists is updated.
        </p>

        {parsed && (
          <div className="rounded-xl border border-[var(--color-line)]">
            <div className="flex items-center justify-between px-3 py-2 text-[13px]">
              <span className="font-medium text-[var(--color-ink)]">{parsed.rows.length} ready</span>
              {parsed.skipped > 0 && <span className="text-[var(--color-ink-faint)]">{parsed.skipped} skipped (no name)</span>}
            </div>
            {preview.length > 0 && (
              <div className="overflow-x-auto border-t border-[var(--color-line)]">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                      <th className="px-3 py-1.5">Name</th><th className="px-2 py-1.5">Category</th>
                      <th className="px-2 py-1.5">Brand</th><th className="px-2 py-1.5">Pack</th>
                      <th className="px-2 py-1.5 text-right">Price</th><th className="px-2 py-1.5 text-right">Cost</th>
                      <th className="px-3 py-1.5 text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r, i) => (
                      <tr key={i} className="border-t border-[var(--color-line)]">
                        <td className="px-3 py-1.5 text-[var(--color-ink)]">{r.name}</td>
                        <td className="px-2 py-1.5 text-[var(--color-ink-soft)]">{r.category || "—"}</td>
                        <td className="px-2 py-1.5 text-[var(--color-ink-soft)]">{r.brand || "—"}</td>
                        <td className="px-2 py-1.5 text-[var(--color-ink-soft)]">{r.pack || "—"}</td>
                        <td className="px-2 py-1.5 text-right tnum">{r.price || 0}</td>
                        <td className="px-2 py-1.5 text-right tnum">{r.cost || 0}</td>
                        <td className="px-3 py-1.5 text-right tnum">{r.stock || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsed.rows.length > preview.length && (
                  <p className="px-3 py-1.5 text-[11px] text-[var(--color-ink-faint)]">
                    + {parsed.rows.length - preview.length} more…
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {result && (
          result.ok ? (
            <p className="rounded-lg bg-[var(--color-success-soft,#e8f5ee)] px-3 py-2 text-[13px] font-medium text-[var(--color-success,#1a7f46)]">
              Done — {result.inserted} added, {result.updated} updated
              {result.categoriesCreated ? `, ${result.categoriesCreated} new categories` : ""}
              {result.brandsCreated ? `, ${result.brandsCreated} new brands` : ""}.
            </p>
          ) : (
            <p className="text-xs font-medium text-[var(--color-danger)]">{result.error}</p>
          )
        )}
      </div>
    </Modal>
  );
}

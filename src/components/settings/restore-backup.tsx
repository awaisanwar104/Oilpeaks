"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Upload, RotateCcw, CheckCircle2, AlertTriangle } from "lucide-react";

type Counts = { added: number; skipped: number };
type RestoreMode = "merge" | "replace";
type RestoreResult =
  | { ok: true; mode?: RestoreMode; added: number; skipped: number; detail: Record<string, Counts> }
  | { ok: false; error: string };

const LABELS: Record<string, string> = {
  categories: "Categories",
  brands: "Brands",
  products: "Products",
  customers: "Customers",
  suppliers: "Suppliers",
  invoices: "Sales",
  invoiceItems: "Sale items",
  expenses: "Expenses",
  purchases: "Purchases",
  purchaseItems: "Purchase items",
  supplierPayments: "Supplier payments",
  khataPayments: "Khata payments",
  vehicles: "Vehicles",
};

export function RestoreBackup() {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [mode, setMode] = React.useState<RestoreMode>("merge");
  const [result, setResult] = React.useState<RestoreResult | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return;
    setFileName(file.name);
    setResult(null);

    if (mode === "replace") {
      const typed = prompt(
        `FULL REPLACE from "${file.name}".\n\n` +
          "This DELETES all current sales, customers, products, khata, purchases and " +
          "suppliers for your shop, then loads everything from this file. Your login and " +
          "shop profile are kept. This cannot be undone.\n\n" +
          "Type REPLACE to confirm:",
      );
      if (typed !== "REPLACE") return;
    } else if (
      !confirm(
        `Restore from "${file.name}"?\n\nThis ADDS any records from the file that aren't already here. ` +
          `It never deletes and never overwrites what you already have — existing records are kept as they are. Continue?`,
      )
    ) {
      return;
    }

    setBusy(true);
    try {
      const text = await file.text();
      const qs = mode === "replace" ? "?mode=replace&confirm=REPLACE" : "";
      const res = await fetch(`/api/import/restore${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: text,
      });
      const json = (await res.json()) as RestoreResult;
      setResult(json);
      if (json.ok) router.refresh();
    } catch {
      setResult({ ok: false, error: "Couldn't read or upload that file." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 border-t border-[var(--color-line)] pt-4">
      <div className="flex items-center gap-2">
        <RotateCcw className="size-4 text-[var(--color-brand-600)]" />
        <h4 className="text-[14px] font-semibold tracking-tight text-[var(--color-ink)]">Restore from backup</h4>
      </div>
      <p className="mt-1 text-[13px] text-[var(--color-ink-soft)]">
        Load a backup file back in — for example on a fresh account after data loss, or to roll back to a
        snapshot. Choose how it should be applied:
      </p>

      {/* Mode selector */}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label
          className={`cursor-pointer rounded-lg border px-3 py-2.5 text-[13px] ${
            mode === "merge"
              ? "border-[var(--color-brand-300)] bg-[var(--color-brand-50)]"
              : "border-[var(--color-line)] bg-white hover:bg-[#fafbfc]"
          }`}
        >
          <span className="flex items-center gap-2 font-semibold text-[var(--color-ink)]">
            <input
              type="radio"
              name="restore-mode"
              checked={mode === "merge"}
              onChange={() => setMode("merge")}
            />
            Add missing <span className="text-[11px] font-normal text-[var(--color-positive)]">(safe)</span>
          </span>
          <span className="mt-0.5 block pl-6 text-[12px] text-[var(--color-ink-soft)]">
            Only adds records not already here. Never deletes or overwrites.
          </span>
        </label>
        <label
          className={`cursor-pointer rounded-lg border px-3 py-2.5 text-[13px] ${
            mode === "replace"
              ? "border-[var(--color-danger)] bg-[var(--color-danger-soft)]"
              : "border-[var(--color-line)] bg-white hover:bg-[#fafbfc]"
          }`}
        >
          <span className="flex items-center gap-2 font-semibold text-[var(--color-ink)]">
            <input
              type="radio"
              name="restore-mode"
              checked={mode === "replace"}
              onChange={() => setMode("replace")}
            />
            Full replace <span className="text-[11px] font-normal text-[var(--color-danger)]">(wipes data)</span>
          </span>
          <span className="mt-0.5 block pl-6 text-[12px] text-[var(--color-ink-soft)]">
            Deletes everything first, then loads the file. Can&apos;t be undone.
          </span>
        </label>
      </div>

      <input ref={inputRef} type="file" accept="application/json,.json" onChange={onPick} className="hidden" />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-white px-4 py-2 text-sm font-semibold text-[var(--color-ink)] hover:bg-[#f7f8fa] disabled:opacity-60"
      >
        <Upload className="size-4" /> {busy ? "Restoring…" : "Choose backup file"}
      </button>

      {result?.ok && (
        <div className="mt-3 rounded-lg border border-[var(--color-positive)] bg-[var(--color-positive-soft)] px-3 py-2.5">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--color-positive)]">
            <CheckCircle2 className="size-4" />
            {result.mode === "replace"
              ? `Shop replaced from backup — ${result.added} records loaded`
              : `Restore complete — ${result.added} added, ${result.skipped} already present`}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] text-[var(--color-ink-soft)]">
            {Object.entries(result.detail)
              .filter(([, c]) => c.added > 0)
              .map(([k, c]) => (
                <span key={k}>
                  {LABELS[k] ?? k}: +{c.added}
                </span>
              ))}
            {result.added === 0 && <span>Everything in the file was already here — nothing to add.</span>}
          </div>
        </div>
      )}
      {result && !result.ok && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-2.5 text-[13px] text-[var(--color-danger)]">
          <AlertTriangle className="size-4 shrink-0" /> {result.error}
          {fileName ? ` (${fileName})` : ""}
        </div>
      )}
    </div>
  );
}

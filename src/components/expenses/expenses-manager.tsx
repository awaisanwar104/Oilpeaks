"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Pencil, Receipt } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { pkr } from "@/lib/utils";
import type { Expense } from "@/db/schema";
import { addExpense, updateExpense, deleteExpense } from "@/app/(app)/expenses/actions";

const CATEGORIES = ["Rent", "Utilities", "Salaries", "Purchases", "Maintenance", "Marketing", "Misc"];

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// Local YYYY-MM-DD for a date input (no timezone shift to UTC).
function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function ExpensesManager({ expenses }: { expenses: Expense[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const openNew = () => { setEditing(null); setError(null); setOpen(true); };
  const openEdit = (e: Expense) => { setEditing(e); setError(null); setOpen(true); };

  return (
    <Card>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">Expenses</h3>
        <div className="flex items-center gap-2">
          <Badge tone="neutral">{expenses.length}</Badge>
          <Button size="sm" onClick={openNew}>
            <Plus className="size-4" /> Record expense
          </Button>
        </div>
      </div>

      {expenses.length === 0 ? (
        <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-14 text-center">
          <Receipt className="size-7 text-[var(--color-ink-faint)]" />
          <p className="text-sm text-[var(--color-ink-soft)]">No expenses recorded yet.</p>
        </div>
      ) : (
        <>
        {/* Mobile: stacked cards */}
        <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)] sm:hidden">
          {expenses.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{e.category}</Badge>
                  <span className="text-xs text-[var(--color-ink-faint)]">{fmt(e.createdAt)}</span>
                </div>
                {e.note && <div className="mt-1 truncate text-xs text-[var(--color-ink-soft)]">{e.note}</div>}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <span className="mr-1 text-[13px] font-semibold tnum text-[var(--color-danger)]">−{pkr(e.amount)}</span>
                <button
                  title="Edit"
                  onClick={() => openEdit(e)}
                  className="grid size-9 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] hover:text-[var(--color-brand-600)]"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  title="Delete"
                  onClick={() => {
                    if (!confirm("Delete this expense?")) return;
                    start(async () => {
                      const r = await deleteExpense(e.id);
                      if (!r.ok) alert(r.error);
                      else router.refresh();
                    });
                  }}
                  className="grid size-9 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop: table */}
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                <th className="px-5 py-2.5 font-medium">Category</th>
                <th className="px-3 py-2.5 font-medium">Note</th>
                <th className="px-3 py-2.5 font-medium">Date</th>
                <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                <th className="px-5 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                  <td className="px-5 py-3"><Badge tone="neutral">{e.category}</Badge></td>
                  <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">{e.note ?? "—"}</td>
                  <td className="px-3 py-3 text-[13px] text-[var(--color-ink-faint)]">{fmt(e.createdAt)}</td>
                  <td className="px-3 py-3 text-right text-[13px] font-semibold tnum text-[var(--color-danger)]">−{pkr(e.amount)}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        title="Edit"
                        onClick={() => openEdit(e)}
                        className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] hover:text-[var(--color-brand-600)]"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        title="Delete"
                        onClick={() => {
                          if (!confirm("Delete this expense?")) return;
                          start(async () => {
                            const r = await deleteExpense(e.id);
                            if (!r.ok) alert(r.error);
                            else router.refresh();
                          });
                        }}
                        className="grid size-8 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[#f1f3f6] hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit expense" : "Record expense"}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button size="sm" type="submit" form="expense-form" disabled={pending}>
              {pending ? "Saving…" : editing ? "Save changes" : "Save expense"}
            </Button>
          </>
        }
      >
        <form
          id="expense-form"
          key={editing?.id ?? "new"}
          className="flex flex-col gap-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            const fd = new FormData(ev.currentTarget);
            const input = {
              category: String(fd.get("category") || ""),
              amount: Number(fd.get("amount") || 0),
              note: String(fd.get("note") || "") || null,
              date: String(fd.get("date") || "") || null,
            };
            start(async () => {
              const r = editing
                ? await updateExpense(editing.id, input)
                : await addExpense(input);
              if (!r.ok) setError(r.error ?? "Failed");
              else { setOpen(false); router.refresh(); }
            });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Select name="category" defaultValue={editing?.category ?? "Rent"}>
                {/* keep an unknown legacy category selectable */}
                {(editing && !CATEGORIES.includes(editing.category)
                  ? [editing.category, ...CATEGORIES]
                  : CATEGORIES
                ).map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Amount (PKR)">
              <Input name="amount" type="number" min={1} step="1" required autoFocus placeholder="5000" defaultValue={editing ? editing.amount : ""} />
            </Field>
          </div>
          <Field label="Date">
            <Input name="date" type="date" defaultValue={isoDate(editing ? editing.createdAt : new Date())} />
          </Field>
          <Field label="Note (optional)">
            <Textarea name="note" placeholder="What was this for?" defaultValue={editing?.note ?? ""} />
          </Field>
          {error && <p className="text-xs font-medium text-[var(--color-danger)]">{error}</p>}
        </form>
      </Modal>
    </Card>
  );
}

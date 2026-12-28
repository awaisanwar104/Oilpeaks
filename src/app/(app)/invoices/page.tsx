import { connection } from "next/server";
import Link from "next/link";
import { ReceiptText, ChevronLeft, ChevronRight, Search, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { invoicesPage, invoiceTotals } from "@/db/queries";
import { isInvoicePaid } from "@/lib/money";
import { pkr, num } from "@/lib/utils";

export const instant = false;

const PER_PAGE = 25;

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

type SP = { page?: string; query?: string; from?: string; to?: string };

function qs(params: Record<string, string | number | undefined>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== null) s.set(k, String(v));
  }
  const str = s.toString();
  return str ? `?${str}` : "";
}

/* Invoices = the document view. Every row is an invoice you can open and print
   as a receipt. (The money view — totals, cash vs khata — lives under Sales.) */
export default async function InvoicesPage({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  const sp = await searchParams;
  const filters = {
    query: sp.query?.trim() || undefined,
    from: sp.from || undefined,
    to: sp.to || undefined,
  };
  const hasFilter = Boolean(filters.query || filters.from || filters.to);

  const stats = await invoiceTotals(filters);
  const pageCount = Math.max(1, Math.ceil(stats.count / PER_PAGE));
  const page = Math.min(Math.max(1, Number(sp.page) || 1), pageCount);
  const rows = await invoicesPage(PER_PAGE, (page - 1) * PER_PAGE, filters);

  const firstShown = stats.count === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const lastShown = Math.min(page * PER_PAGE, stats.count);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col gap-3 border-b border-[var(--color-line)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
              <ReceiptText className="size-4 text-[var(--color-brand-600)]" /> Invoices
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-ink-faint)]">
              {num(stats.count)} invoice{stats.count === 1 ? "" : "s"}
              {hasFilter ? " (filtered)" : ""} · open any one to view or print the receipt.
            </p>
          </div>
          <form method="GET" className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
              <input
                name="query"
                defaultValue={filters.query ?? ""}
                placeholder="Invoice no. or customer"
                className="h-9 w-full rounded-lg border border-[var(--color-line)] bg-white pl-8 pr-3 text-[13px] outline-none focus:border-[var(--color-brand-300)] sm:w-64"
              />
            </div>
            {filters.from && <input type="hidden" name="from" value={filters.from} />}
            {filters.to && <input type="hidden" name="to" value={filters.to} />}
          </form>
        </div>

        {rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-[var(--color-ink-faint)]">
            {hasFilter ? "No invoices match your search." : "No invoices yet. They'll appear here as you bill sales."}
          </p>
        ) : (
          <>
            {/* Mobile cards */}
            <ul className="divide-y divide-[var(--color-line)] sm:hidden">
              {rows.map((r) => {
                const paid = isInvoicePaid({ paymentType: r.paymentType, remaining: r.remaining, customerKhata: r.custKhata });
                return (
                  <li key={r.id}>
                    <Link href={`/receipt/${r.id}`} target="_blank" className="flex items-center gap-3 px-4 py-3 active:bg-[#f7f8fa]">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px] font-semibold text-[var(--color-ink)]">{r.number}</span>
                          <Badge tone={paid ? "positive" : "warning"}>{paid ? "Paid" : "Khata"}</Badge>
                        </div>
                        <div className="truncate text-xs text-[var(--color-ink-soft)]">
                          {r.customerName || "Walk-in"} · {fmt(new Date(r.createdAt))}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[13px] font-semibold text-[var(--color-ink)]">{pkr(Number(r.total))}</div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-brand-700)]">
                          <Eye className="size-3" /> Receipt
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>

            {/* Desktop table */}
            <table className="hidden w-full text-left text-[13px] sm:table">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                  <th className="px-5 py-2.5 font-medium">Invoice</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Customer</th>
                  <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-5 py-2.5 text-right font-medium">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const paid = isInvoicePaid({ paymentType: r.paymentType, remaining: r.remaining, customerKhata: r.custKhata });
                  return (
                    <tr key={r.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#f7f8fa]">
                      <td className="px-5 py-2.5 font-mono font-semibold text-[var(--color-ink)]">{r.number}</td>
                      <td className="px-3 py-2.5 text-[var(--color-ink-soft)]">{fmt(new Date(r.createdAt))}</td>
                      <td className="px-3 py-2.5 text-[var(--color-ink)]">{r.customerName || "Walk-in"}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-[var(--color-ink)]">{pkr(Number(r.total))}</td>
                      <td className="px-3 py-2.5">
                        <Badge tone={paid ? "positive" : "warning"}>{paid ? "Paid" : "Khata"}</Badge>
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <Link
                          href={`/receipt/${r.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:bg-white"
                        >
                          <Eye className="size-3.5" /> View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}

        {pageCount > 1 && (
          <div className="flex items-center justify-between border-t border-[var(--color-line)] px-5 py-3 text-[13px]">
            <span className="text-[var(--color-ink-faint)]">
              {firstShown}–{lastShown} of {num(stats.count)}
            </span>
            <div className="flex items-center gap-1.5">
              <PageLink disabled={page <= 1} href={`/invoices${qs({ ...filters, page: page - 1 })}`}>
                <ChevronLeft className="size-4" />
              </PageLink>
              <span className="px-2 text-[var(--color-ink-soft)]">
                {page} / {pageCount}
              </span>
              <PageLink disabled={page >= pageCount} href={`/invoices${qs({ ...filters, page: page + 1 })}`}>
                <ChevronRight className="size-4" />
              </PageLink>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function PageLink({ disabled, href, children }: { disabled: boolean; href: string; children: React.ReactNode }) {
  const cls = "grid size-8 place-items-center rounded-lg border border-[var(--color-line)]";
  if (disabled) return <span className={`${cls} text-[var(--color-ink-faint)] opacity-40`}>{children}</span>;
  return (
    <Link href={href} className={`${cls} text-[var(--color-ink-soft)] hover:bg-white`}>
      {children}
    </Link>
  );
}

import { connection } from "next/server";
import Link from "next/link";
import { TrendingUp, Wallet, NotebookPen, Receipt, ChevronLeft, ChevronRight, Search, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { invoicesPage, invoiceTotals } from "@/db/queries";
import { isInvoicePaid } from "@/lib/money";
import { pkr, num } from "@/lib/utils";
import { VoidSaleButton } from "@/components/incomes/void-sale-button";

export const instant = false;

const PER_PAGE = 20;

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

export default async function IncomesPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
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
  const invoices = await invoicesPage(PER_PAGE, (page - 1) * PER_PAGE, filters);

  const firstShown = stats.count === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const lastShown = Math.min(page * PER_PAGE, stats.count);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={TrendingUp} label="Total sales" value={pkr(stats.total)} sub={`${num(stats.count)} invoices`} />
        <Stat icon={Wallet} tone="positive" label="Collected" value={pkr(stats.collected)} sub="Cash in hand" />
        <Stat icon={NotebookPen} tone="warning" label="On Khata" value={pkr(stats.onKhata)} sub="Unpaid credit (now)" />
        <Stat icon={Receipt} label="Invoices" value={num(stats.count)} sub={hasFilter ? "Filtered" : "All time"} />
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            Sales &amp; Invoices
          </h3>
          <Badge tone="neutral">{num(stats.count)}</Badge>
        </div>

        {/* Filters */}
        <form
          method="get"
          className="flex flex-col gap-2 border-t border-[var(--color-line)] px-5 py-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-[var(--color-ink-soft)]">Customer / invoice</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-ink-faint)]" />
              <input
                name="query"
                defaultValue={filters.query ?? ""}
                placeholder="Name or invoice no…"
                className="h-9 w-full rounded-lg border border-[var(--color-line)] bg-white pl-9 pr-3 text-sm outline-none focus:border-[var(--color-brand-300)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-ink-soft)]">From</label>
            <input
              type="date"
              name="from"
              defaultValue={filters.from ?? ""}
              className="h-9 rounded-lg border border-[var(--color-line)] bg-white px-2.5 text-sm outline-none focus:border-[var(--color-brand-300)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-ink-soft)]">To</label>
            <input
              type="date"
              name="to"
              defaultValue={filters.to ?? ""}
              className="h-9 rounded-lg border border-[var(--color-line)] bg-white px-2.5 text-sm outline-none focus:border-[var(--color-brand-300)]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 rounded-lg bg-[var(--color-brand-600)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-brand-700)]"
            >
              Filter
            </button>
            {hasFilter && (
              <Link
                href="/incomes"
                className="h-9 rounded-lg border border-[var(--color-line)] px-3 text-sm font-medium leading-9 text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]"
              >
                Clear
              </Link>
            )}
          </div>
        </form>

        {invoices.length === 0 ? (
          <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-14 text-center">
            <Receipt className="size-7 text-[var(--color-ink-faint)]" />
            <p className="text-sm text-[var(--color-ink-soft)]">
              {hasFilter ? "No invoices match these filters." : "No invoices yet — bill a vehicle in Quick POS."}
            </p>
          </div>
        ) : (
          <>
          {/* Mobile: stacked cards */}
          <div className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)] sm:hidden">
            {invoices.map((i) => {
              const paid = isInvoicePaid({ paymentType: i.paymentType, remaining: i.remaining, customerKhata: i.custKhata });
              return (
                <div key={i.id} className="flex items-center gap-3 px-5 py-3">
                  <Link
                    href={`/receipt/${i.id}`}
                    target="_blank"
                    className="flex min-w-0 flex-1 items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold tnum text-[var(--color-ink)]">{i.number}</div>
                      <div className="truncate text-xs text-[var(--color-ink-soft)]">
                        {i.customerName ?? "Walk-in"} · {fmt(i.createdAt)}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge tone="neutral">{i.paymentType === "khata" ? "Khata" : "Cash"}</Badge>
                        {paid ? <Badge tone="positive">Paid</Badge> : <Badge tone="warning">Unpaid</Badge>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[15px] font-semibold tnum text-[var(--color-ink)]">{pkr(i.total)}</span>
                      <Eye className="size-4 text-[var(--color-ink-faint)]" />
                    </div>
                  </Link>
                  <VoidSaleButton invoiceId={i.id} number={i.number} iconOnly className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--color-ink-faint)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] disabled:opacity-40" />
                </div>
              );
            })}
          </div>

          {/* Desktop: table */}
          <div className="hidden overflow-x-auto border-t border-[var(--color-line)] sm:block">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                  <th className="px-5 py-2.5 font-medium">Invoice</th>
                  <th className="px-3 py-2.5 font-medium">Customer</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Payment</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 text-right font-medium">Total</th>
                  <th className="px-5 py-2.5 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((i) => {
                  const paid = isInvoicePaid({ paymentType: i.paymentType, remaining: i.remaining, customerKhata: i.custKhata });
                  return (
                    <tr key={i.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                      <td className="px-5 py-3 text-[13px] font-medium tnum text-[var(--color-ink)]">{i.number}</td>
                      <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">{i.customerName ?? "Walk-in"}</td>
                      <td className="px-3 py-3 text-[13px] text-[var(--color-ink-faint)]">{fmt(i.createdAt)}</td>
                      <td className="px-3 py-3">
                        {i.paymentType === "khata" ? (
                          <Badge tone="neutral">Khata</Badge>
                        ) : (
                          <Badge tone="neutral">Cash</Badge>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {paid ? (
                          <Badge tone="positive">Paid</Badge>
                        ) : (
                          <Badge tone="warning">Unpaid</Badge>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right text-[13px] font-semibold tnum text-[var(--color-ink)]">{pkr(i.total)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/receipt/${i.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:bg-[#fafbfc]"
                          >
                            <Eye className="size-3.5" /> View
                          </Link>
                          <VoidSaleButton invoiceId={i.id} number={i.number} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
        {stats.count > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-line)] px-5 py-3 text-[13px] text-[var(--color-ink-soft)]">
            <span>
              Showing <span className="font-medium text-[var(--color-ink)]">{firstShown}–{lastShown}</span> of{" "}
              <span className="font-medium text-[var(--color-ink)]">{num(stats.count)}</span>
            </span>
            {pageCount > 1 && (
              <div className="flex items-center gap-1">
                <PageLink sp={sp} page={page - 1} disabled={page <= 1}>
                  <ChevronLeft className="size-4" /> Prev
                </PageLink>
                <span className="px-2 tnum">Page {page} / {pageCount}</span>
                <PageLink sp={sp} page={page + 1} disabled={page >= pageCount}>
                  Next <ChevronRight className="size-4" />
                </PageLink>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function PageLink({
  sp,
  page,
  disabled,
  children,
}: {
  sp: SP;
  page: number;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const cls =
    "inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--color-line)] px-2.5 text-[13px] font-medium";
  if (disabled) {
    return <span className={`${cls} text-[var(--color-ink-faint)] opacity-40`}>{children}</span>;
  }
  const href = `/incomes${qs({ query: sp.query, from: sp.from, to: sp.to, page })}`;
  return (
    <Link href={href} className={`${cls} text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]`}>
      {children}
    </Link>
  );
}

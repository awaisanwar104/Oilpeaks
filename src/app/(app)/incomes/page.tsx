import { connection } from "next/server";
import Link from "next/link";
import { TrendingUp, Wallet, NotebookPen, Receipt, ChevronLeft, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stat } from "@/components/ui/stat";
import { invoicesPage, invoiceTotals } from "@/db/queries";
import { pkr, num } from "@/lib/utils";

export const instant = false;

const PER_PAGE = 20;

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function IncomesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const stats = await invoiceTotals();
  const pageCount = Math.max(1, Math.ceil(stats.count / PER_PAGE));
  const page = Math.min(Math.max(1, Number(sp.page) || 1), pageCount);
  const invoices = await invoicesPage(PER_PAGE, (page - 1) * PER_PAGE);

  const firstShown = stats.count === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const lastShown = Math.min(page * PER_PAGE, stats.count);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={TrendingUp} label="Total sales" value={pkr(stats.total)} sub={`${num(stats.count)} invoices`} />
        <Stat icon={Wallet} tone="positive" label="Collected" value={pkr(stats.collected)} sub="Cash in hand" />
        <Stat icon={NotebookPen} tone="warning" label="On Khata" value={pkr(stats.onKhata)} sub="Unpaid credit" />
        <Stat icon={Receipt} label="Invoices" value={num(stats.count)} sub="All time" />
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[15px] font-semibold tracking-tight text-[var(--color-ink)]">
            Sales &amp; Invoices
          </h3>
          <Badge tone="neutral">{num(stats.count)}</Badge>
        </div>
        {invoices.length === 0 ? (
          <div className="grid place-items-center gap-2 border-t border-[var(--color-line)] py-14 text-center">
            <Receipt className="size-7 text-[var(--color-ink-faint)]" />
            <p className="text-sm text-[var(--color-ink-soft)]">No invoices yet — bill a vehicle in Quick POS.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-y border-[var(--color-line)] text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                  <th className="px-5 py-2.5 font-medium">Invoice</th>
                  <th className="px-3 py-2.5 font-medium">Customer</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Payment</th>
                  <th className="px-5 py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id} className="border-b border-[var(--color-line)] last:border-0 hover:bg-[#fafbfc]">
                    <td className="px-5 py-3 text-[13px] font-medium tnum text-[var(--color-ink)]">{i.number}</td>
                    <td className="px-3 py-3 text-[13px] text-[var(--color-ink-soft)]">{i.customerName ?? "Walk-in"}</td>
                    <td className="px-3 py-3 text-[13px] text-[var(--color-ink-faint)]">{fmt(i.createdAt)}</td>
                    <td className="px-3 py-3">
                      {i.paymentType === "khata" ? (
                        <Badge tone="warning">Khata · {pkr(i.remaining)} due</Badge>
                      ) : (
                        <Badge tone="positive">Cash</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-[13px] font-semibold tnum text-[var(--color-ink)]">{pkr(i.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {stats.count > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-line)] px-5 py-3 text-[13px] text-[var(--color-ink-soft)]">
            <span>
              Showing <span className="font-medium text-[var(--color-ink)]">{firstShown}–{lastShown}</span> of{" "}
              <span className="font-medium text-[var(--color-ink)]">{num(stats.count)}</span>
            </span>
            {pageCount > 1 && (
              <div className="flex items-center gap-1">
                <PageLink page={page - 1} disabled={page <= 1}>
                  <ChevronLeft className="size-4" /> Prev
                </PageLink>
                <span className="px-2 tnum">Page {page} / {pageCount}</span>
                <PageLink page={page + 1} disabled={page >= pageCount}>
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
  page,
  disabled,
  children,
}: {
  page: number;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const cls =
    "inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--color-line)] px-2.5 text-[13px] font-medium";
  if (disabled) {
    return <span className={`${cls} text-[var(--color-ink-faint)] opacity-40`}>{children}</span>;
  }
  return (
    <Link href={`/incomes?page=${page}`} className={`${cls} text-[var(--color-ink-soft)] hover:bg-[#f1f3f6]`}>
      {children}
    </Link>
  );
}

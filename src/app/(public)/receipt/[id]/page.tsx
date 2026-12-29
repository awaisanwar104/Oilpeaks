import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { getReceipt } from "@/db/queries";
import { ensureSchema } from "@/db/ensure-schema";
import { getSession } from "@/lib/auth";
import { pkr, num } from "@/lib/utils";
import { PrintButton } from "./print-button";

export const instant = false;

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  // Public page (no auth) — make sure the branded-receipt columns exist.
  try {
    await ensureSchema();
  } catch {
    /* best effort */
  }
  const data = await getReceipt(id);
  if (!data) notFound();

  // Only the signed-in shopkeeper sees the "Back to dashboard" button —
  // customers opening the shared link stay on a clean receipt.
  const session = await getSession();
  const isStaff = !!session;

  const { invoice, shop, items } = data;
  const date = new Date(invoice.createdAt).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-md">
        {isStaff && (
          <div className="mb-4 print:hidden">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-line)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[#fafbfc]"
            >
              <LayoutDashboard className="size-4" /> Back to dashboard
            </Link>
          </div>
        )}
        {invoice.voidedAt && (
          <div className="mb-4 rounded-xl border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-4 py-2.5 text-center text-sm font-semibold text-[var(--color-danger)]">
            VOIDED — this sale was returned and is no longer valid.
          </div>
        )}
        <div className={`rounded-2xl border border-[var(--color-line)] bg-white p-6 shadow-sm print:border-0 print:shadow-none ${invoice.voidedAt ? "opacity-70" : ""}`}>
          {/* Branded header */}
          <div className="flex flex-col items-center text-center">
            {shop?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shop.logoUrl}
                alt={`${shop?.name ?? "Shop"} logo`}
                className="mb-3 h-16 w-auto object-contain"
              />
            ) : null}
            <h1 className="text-xl font-bold tracking-tight text-[var(--color-ink)]">
              {shop?.name ?? "Receipt"}
            </h1>
            {shop?.address ? (
              <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">{shop.address}</p>
            ) : null}
            <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
              {[shop?.phone, shop?.ntn ? `NTN: ${shop.ntn}` : null]
                .filter(Boolean)
                .join("  ·  ")}
            </p>
          </div>

          <div className="my-4 border-t border-dashed border-[var(--color-line)]" />

          {/* Invoice meta */}
          <div className="flex items-center justify-between text-xs text-[var(--color-ink-soft)]">
            <span>
              Invoice <span className="font-semibold text-[var(--color-ink)]">{invoice.number}</span>
            </span>
            <span>{date}</span>
          </div>
          {invoice.customerName ? (
            <div className="mt-1 text-xs text-[var(--color-ink-soft)]">
              Customer: <span className="font-medium text-[var(--color-ink)]">{invoice.customerName}</span>
            </div>
          ) : null}

          {/* Items */}
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-line)] text-left text-[11px] uppercase tracking-wide text-[var(--color-ink-faint)]">
                <th className="pb-1.5 font-medium">Item</th>
                <th className="pb-1.5 text-center font-medium">Qty</th>
                <th className="pb-1.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-[var(--color-line)]/60">
                  <td className="py-1.5 pr-2 text-[var(--color-ink)]">{it.name}</td>
                  <td className="py-1.5 text-center tnum text-[var(--color-ink-soft)]">{it.quantity}</td>
                  <td className="py-1.5 text-right tnum text-[var(--color-ink)]">{pkr(it.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="mt-4 space-y-1.5 text-sm">
            <Line label="Subtotal" value={pkr(invoice.subtotal)} />
            {invoice.discount > 0 && <Line label="Discount" value={`- ${pkr(invoice.discount)}`} />}
            {invoice.tax > 0 && (
              <Line
                label={shop?.taxPercent ? `Tax / GST (${num(shop.taxPercent)}%)` : "Tax / GST"}
                value={pkr(invoice.tax)}
              />
            )}
            <div className="flex items-center justify-between border-t border-[var(--color-line)] pt-2 text-base font-bold text-[var(--color-ink)]">
              <span>Total</span>
              <span className="tnum">{pkr(invoice.total)}</span>
            </div>
            <Line label="Received" value={pkr(invoice.amountReceived)} />
            {invoice.remaining > 0 && (
              <div className="flex items-center justify-between font-medium text-[var(--color-warning)]">
                <span>Balance (Khata)</span>
                <span className="tnum">{pkr(invoice.remaining)}</span>
              </div>
            )}
          </div>

          <div className="my-4 border-t border-dashed border-[var(--color-line)]" />

          {shop?.receiptFooter ? (
            <p className="whitespace-pre-line text-center text-xs text-[var(--color-ink-soft)]">
              {shop.receiptFooter}
            </p>
          ) : (
            <p className="text-center text-xs text-[var(--color-ink-soft)]">
              Thank you for your business!
            </p>
          )}
          <p className="mt-3 text-center text-[11px] text-[var(--color-ink-faint)]">
            Powered by <span className="font-semibold text-[var(--color-brand-600)]">Oilpeaks</span>
          </p>
        </div>

        <div className="mt-5 flex justify-center print:hidden">
          <PrintButton />
        </div>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-[var(--color-ink-soft)]">
      <span>{label}</span>
      <span className="tnum text-[var(--color-ink)]">{value}</span>
    </div>
  );
}

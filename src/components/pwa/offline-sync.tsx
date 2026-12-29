"use client";

import { useEffect, useRef, useState } from "react";
import { CloudOff, RefreshCw, CheckCircle2 } from "lucide-react";
import { createInvoice } from "@/app/(app)/pos/actions";
import { useOnline } from "@/lib/use-online";
import { loadPending, removePending, usePendingSales } from "@/lib/offline-sales";

/** Mounted once (in AppShell). Watches the offline-sale queue and flushes it to
 *  the server whenever the connection is up — from any screen, not just POS. A
 *  queued sale carries its clientRef, so re-sending is idempotent (no double
 *  billing). Also warns before the app is closed with unsynced sales. */
export function OfflineSync() {
  const online = useOnline();
  const pending = usePendingSales();
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(0);
  const busy = useRef(false);

  // Flush the queue when we're online and something is waiting.
  useEffect(() => {
    if (!online || busy.current) return;
    const queue = loadPending();
    if (queue.length === 0) return;

    busy.current = true;
    setSyncing(true);
    let done = 0;
    (async () => {
      for (const sale of queue) {
        try {
          const res = await createInvoice({
            customerId: sale.customerId,
            customerName: sale.customerName,
            items: sale.items,
            discount: sale.discount,
            paymentType: sale.paymentType,
            amountReceived: sale.amountReceived,
            clientRef: sale.clientRef,
          });
          // Only drop it from the queue on a definite server answer. A network
          // failure throws and leaves the sale queued for the next attempt.
          if (res.ok || res.error) {
            removePending(sale.clientRef);
            done += 1;
          }
        } catch {
          break; // lost connection mid-flush — stop; we'll retry on reconnect
        }
      }
      busy.current = false;
      setSyncing(false);
      if (done > 0) {
        setJustSynced(done);
        setTimeout(() => setJustSynced(0), 4000);
      }
    })();
  }, [online, pending.length]);

  // Guard against closing the app with sales still on the device only.
  useEffect(() => {
    if (pending.length === 0) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending.length]);

  const count = pending.length;
  if (count === 0 && justSynced === 0) return null;

  let tone: string, Icon: typeof CloudOff, text: string;
  if (count > 0 && syncing) {
    tone = "bg-[var(--color-brand-600)] text-white";
    Icon = RefreshCw;
    text = `Syncing ${count} sale${count > 1 ? "s" : ""}…`;
  } else if (count > 0) {
    tone = "bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/30";
    Icon = CloudOff;
    text = `${count} sale${count > 1 ? "s" : ""} waiting to sync`;
  } else {
    tone = "bg-[var(--color-positive-soft)] text-[var(--color-positive)] border border-[var(--color-positive)]/30";
    Icon = CheckCircle2;
    text = `${justSynced} sale${justSynced > 1 ? "s" : ""} synced`;
  }

  return (
    <div
      className={`fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium shadow-lg ${tone}`}
      style={{ top: "calc(env(safe-area-inset-top) + 0.6rem)" }}
      role="status"
    >
      <Icon className={`size-4 ${count > 0 && syncing ? "animate-spin" : ""}`} />
      {text}
    </div>
  );
}

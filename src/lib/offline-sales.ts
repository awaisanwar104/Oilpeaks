"use client";

import { useEffect, useState } from "react";

// A sale completed while offline, held on this device until it syncs. The
// payload mirrors createInvoice's input; clientRef makes re-sending idempotent
// (the server returns the same invoice instead of billing twice).
export type PendingSale = {
  clientRef: string;
  createdAt: number;
  customerId: string | null;
  customerName: string | null;
  items: { productId: string; name: string; price: number; quantity: number }[];
  discount: number;
  paymentType: "cash" | "khata";
  amountReceived: number;
  total: number; // for display only
};

const KEY = "oilpeaks_pending_sales";
const EVENT = "oilpeaks:pending-changed";

export function loadPending(): PendingSale[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function write(list: PendingSale[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full / blocked — best effort */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function addPending(sale: PendingSale) {
  const list = loadPending();
  if (list.some((s) => s.clientRef === sale.clientRef)) return;
  list.push(sale);
  write(list);
}

export function removePending(clientRef: string) {
  write(loadPending().filter((s) => s.clientRef !== clientRef));
}

/** Reactive view of the pending queue, updated across components/tabs. */
export function usePendingSales(): PendingSale[] {
  const [list, setList] = useState<PendingSale[]>([]);
  useEffect(() => {
    const sync = () => setList(loadPending());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync); // other tabs
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return list;
}

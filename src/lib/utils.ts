import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional + conflicting Tailwind classes safely. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a number as Pakistani Rupees, e.g. 184500 -> "PKR 184,500". */
export function pkr(amount: number, opts: { compact?: boolean } = {}) {
  if (opts.compact && Math.abs(amount) >= 1000) {
    return `PKR ${(amount / 1000).toLocaleString("en-PK", {
      maximumFractionDigits: 1,
    })}k`;
  }
  return `PKR ${amount.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
}

/** Plain thousands-separated number, e.g. 38500 -> "38,500". */
export function num(n: number) {
  return n.toLocaleString("en-PK", { maximumFractionDigits: 0 });
}

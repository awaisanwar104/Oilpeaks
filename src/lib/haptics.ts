// Tiny haptic feedback for key touch actions. No-op where unsupported
// (iOS Safari ignores vibrate, desktop has no vibrator) — purely additive.

function vibrate(pattern: number | number[]) {
  if (typeof navigator === "undefined") return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* ignore */
  }
}

/** A light tap — e.g. adding an item to the cart. */
export function hapticTap() {
  vibrate(8);
}

/** A success buzz — e.g. a sale completed. */
export function hapticSuccess() {
  vibrate([12, 40, 18]);
}

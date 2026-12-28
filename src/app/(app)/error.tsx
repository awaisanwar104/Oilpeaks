"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface to the browser console; server errors are logged server-side.
    console.error("App error:", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-sm text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[var(--color-danger-soft)] text-[var(--color-danger)]">
          <AlertTriangle className="size-6" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-[var(--color-ink)]">
          Something went wrong
        </h2>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          This page hit an unexpected error. You can try again — if it keeps
          happening, refresh or sign in again.
        </p>
        {error.digest && (
          <p className="mt-2 text-xs text-[var(--color-ink-faint)]">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={reset}>Try again</Button>
          <Button variant="secondary" onClick={() => (window.location.href = "/dashboard")}>
            Go to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}

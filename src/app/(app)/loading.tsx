// Shown while a protected page streams in (Next.js route-level loading UI).
// A generic skeleton that matches the common "stat cards + table" layout.
export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5"
          >
            <div className="skeleton h-8 w-8 rounded-lg" />
            <div className="skeleton mt-3 h-7 w-28" />
            <div className="skeleton mt-2 h-3 w-20" />
          </div>
        ))}
      </div>

      {/* Table / list card */}
      <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)]">
        <div className="flex items-center justify-between px-5 py-4">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton h-6 w-10 rounded-full" />
        </div>
        <div className="border-t border-[var(--color-line)]">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-b border-[var(--color-line)] px-5 py-3.5 last:border-0"
            >
              <div className="skeleton size-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-1/3" />
                <div className="skeleton h-3 w-1/4" />
              </div>
              <div className="skeleton h-6 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

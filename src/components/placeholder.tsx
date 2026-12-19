import { type LucideIcon } from "lucide-react";

export function Placeholder({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-sm text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
          <Icon className="size-7" strokeWidth={2} />
        </div>
        <h2 className="mt-5 text-lg font-semibold tracking-tight text-[var(--color-ink)]">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-[var(--color-ink-soft)]">
          {description}
        </p>
        <span className="mt-4 inline-flex items-center rounded-full bg-[#f1f3f6] px-3 py-1 text-xs font-medium text-[var(--color-ink-soft)]">
          Coming in the next build
        </span>
      </div>
    </div>
  );
}

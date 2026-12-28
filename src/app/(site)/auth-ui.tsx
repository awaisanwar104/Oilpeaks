"use client";

import Link from "next/link";

export const inputClass =
  "w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary";

export const buttonClass =
  "w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60";

export function AuthShell({
  topRight,
  title,
  subtitle,
  children,
  footer,
}: {
  topRight: { href: string; label: string };
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="flex-1 flex flex-col">
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-[1200px] mx-auto px-gutter-lg h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="4" fill="#0037B0" />
              <path d="M6 20L12.5 9L16.5 15.5L19.5 11.5L22 20H6Z" fill="#FFFFFF" />
              <circle cx="19.5" cy="7.5" r="2.5" fill="#FD651E" />
            </svg>
            <span className="font-headline text-headline-sm text-light-on-surface tracking-tight">
              OilPeaks
            </span>
          </Link>
          <Link
            href={topRight.href}
            className="font-label text-label-lg text-light-primary hover:text-light-primary-container transition-colors"
          >
            {topRight.label}
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-gutter-lg py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface mb-2">
              {title}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">{subtitle}</p>
          </div>
          {children}
          {footer && (
            <p className="text-center mt-gutter-lg font-body text-body-md text-light-on-surface-variant">
              {footer}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

export function FieldError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <div className="rounded border border-light-error-container bg-light-error-container px-gutter-md py-2.5 font-body text-body-md text-light-on-error-container">
      {error}
    </div>
  );
}

export function FieldOk({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded border border-light-primary bg-light-surface-container px-gutter-md py-2.5 font-body text-body-md text-light-on-surface">
      {message}
    </div>
  );
}

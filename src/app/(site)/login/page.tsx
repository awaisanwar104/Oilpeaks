"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // NOTE: authentication backend is not wired yet. This routes to the
  // dashboard so the flow is navigable; replace with a real sign-in action.
  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    router.push("/dashboard");
  }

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
            href="/signup"
            className="font-label text-label-lg text-light-primary hover:text-light-primary-container transition-colors"
          >
            Create account
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-gutter-lg py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface mb-2">
              Welcome back
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Sign in to your OilPeaks shop
            </p>
          </div>

          <form
            onSubmit={onSubmit}
            className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="email" className="font-label text-label-sm text-light-on-surface-variant">
                Email or mobile
              </label>
              <input
                id="email"
                name="email"
                type="text"
                required
                autoComplete="username"
                placeholder="manager@shop.pk"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="password" className="font-label text-label-sm text-light-on-surface-variant">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="text-center mt-gutter-lg font-body text-body-md text-light-on-surface-variant">
            New to OilPeaks?{" "}
            <Link href="/signup" className="text-light-primary hover:text-light-primary-container font-label">
              Create a shop account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

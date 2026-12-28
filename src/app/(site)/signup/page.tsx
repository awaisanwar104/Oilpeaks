"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signup } from "../auth-actions";

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const res = await signup({
      shop: String(fd.get("shop") || ""),
      email: String(fd.get("email") || ""),
      password: String(fd.get("password") || ""),
    });
    if (res && res.ok && res.needsVerification) {
      router.push(`/verify-email?email=${encodeURIComponent(res.email)}`);
      return;
    }
    if (res && !res.ok) {
      setError(res.error);
      setLoading(false);
    }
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
            href="/login"
            className="font-label text-label-lg text-light-primary hover:text-light-primary-container transition-colors"
          >
            Sign in
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-gutter-lg py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface mb-2">
              Start your shop
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Set up OilPeaks in minutes — no card required
            </p>
          </div>

          <form
            onSubmit={onSubmit}
            className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg"
          >
            {error && (
              <div className="rounded border border-light-error-container bg-light-error-container px-gutter-md py-2.5 font-body text-body-md text-light-on-error-container">
                {error}
              </div>
            )}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="shop" className="font-label text-label-sm text-light-on-surface-variant">
                Shop name
              </label>
              <input
                id="shop"
                name="shop"
                type="text"
                required
                placeholder="Car Geek Auto Spa"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="email" className="font-label text-label-sm text-light-on-surface-variant">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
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
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
            >
              {loading ? "Creating…" : "Create account"}
            </button>

            <p className="font-body text-label-sm text-light-on-surface-variant text-center">
              By continuing you agree to the Terms & Privacy Policy.
            </p>
          </form>

          <p className="text-center mt-gutter-lg font-body text-body-md text-light-on-surface-variant">
            Already have a shop?{" "}
            <Link href="/login" className="text-light-primary hover:text-light-primary-container font-label">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

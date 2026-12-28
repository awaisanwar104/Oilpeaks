"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { verifyEmail, resendCode } from "../auth-actions";
import { AuthShell, FieldError, FieldOk, inputClass, buttonClass } from "../auth-ui";

function VerifyInner() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") || "";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNote(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const res = await verifyEmail({ email, code: String(fd.get("code") || "") });
    if (res && !res.ok) {
      setError(res.error);
      setLoading(false);
    }
    // On success the action redirects to the dashboard.
  }

  async function onResend() {
    setError(null);
    setNote(null);
    const res = await resendCode({ email, purpose: "signup" });
    setNote(res.ok ? "A new code is on its way to your email." : res.error);
  }

  if (!email) {
    return (
      <AuthShell
        topRight={{ href: "/login", label: "Sign in" }}
        title="Verify your email"
        subtitle="We couldn't find which account to verify."
      >
        <div className="text-center">
          <Link href="/signup" className="text-light-primary font-label">
            Go back to sign up
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      topRight={{ href: "/login", label: "Sign in" }}
      title="Check your email"
      subtitle={`Enter the 6-digit code we sent to ${email}`}
      footer={
        <>
          Entered the wrong email?{" "}
          <Link href="/signup" className="text-light-primary hover:text-light-primary-container font-label">
            Start over
          </Link>
        </>
      }
    >
      <form
        onSubmit={onSubmit}
        className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <FieldError error={error} />
        <FieldOk message={note} />
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="code" className="font-label text-label-sm text-light-on-surface-variant">
            Verification code
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            autoFocus
            placeholder="000000"
            className={`${inputClass} text-center tracking-[0.5em] text-headline-sm`}
          />
        </div>
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? "Verifying…" : "Verify & continue"}
        </button>
        <button
          type="button"
          onClick={onResend}
          className="font-label text-label-md text-light-primary hover:text-light-primary-container"
        >
          Didn&apos;t get it? Resend code
        </button>
      </form>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyInner />
    </Suspense>
  );
}

"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { resetPassword, resendCode } from "../auth-actions";
import { AuthShell, FieldError, FieldOk, inputClass, buttonClass } from "../auth-ui";

function ResetInner() {
  const params = useSearchParams();
  const emailFromQuery = params.get("email") || "";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNote(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const res = await resetPassword({
      email: String(fd.get("email") || emailFromQuery),
      code: String(fd.get("code") || ""),
      password: String(fd.get("password") || ""),
    });
    if (res && !res.ok) {
      setError(res.error);
      setLoading(false);
    }
    // On success the action signs the user in and redirects to the dashboard.
  }

  async function onResend() {
    setError(null);
    setNote(null);
    const res = await resendCode({ email: emailFromQuery, purpose: "reset" });
    setNote(res.ok ? "If that email has an account, a new code is on its way." : res.error);
  }

  return (
    <AuthShell
      topRight={{ href: "/login", label: "Sign in" }}
      title="Set a new password"
      subtitle="Enter the code we emailed you and choose a new password"
      footer={
        <>
          Back to{" "}
          <Link href="/login" className="text-light-primary hover:text-light-primary-container font-label">
            sign in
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
        {!emailFromQuery && (
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="email" className="font-label text-label-sm text-light-on-surface-variant">
              Email
            </label>
            <input id="email" name="email" type="email" required placeholder="manager@shop.pk" className={inputClass} />
          </div>
        )}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="code" className="font-label text-label-sm text-light-on-surface-variant">
            Reset code
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            placeholder="000000"
            className={`${inputClass} text-center tracking-[0.5em] text-headline-sm`}
          />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="password" className="font-label text-label-sm text-light-on-surface-variant">
            New password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className={inputClass}
          />
        </div>
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? "Saving…" : "Reset password & sign in"}
        </button>
        <button
          type="button"
          onClick={onResend}
          className="font-label text-label-md text-light-primary hover:text-light-primary-container"
        >
          Didn&apos;t get a code? Resend
        </button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetInner />
    </Suspense>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { requestPasswordReset } from "../auth-actions";
import { AuthShell, FieldError, inputClass, buttonClass } from "../auth-ui";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") || "");
    const res = await requestPasswordReset({ email });
    if (!res.ok) {
      setError(res.error);
      setLoading(false);
      return;
    }
    // Generic — we always move to the code step whether or not the email exists.
    router.push(`/reset-password?email=${encodeURIComponent(email)}`);
  }

  return (
    <AuthShell
      topRight={{ href: "/login", label: "Sign in" }}
      title="Reset your password"
      subtitle="Enter your account email and we'll send you a code"
      footer={
        <>
          Remembered it?{" "}
          <Link href="/login" className="text-light-primary hover:text-light-primary-container font-label">
            Back to sign in
          </Link>
        </>
      }
    >
      <form
        onSubmit={onSubmit}
        className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <FieldError error={error} />
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="email" className="font-label text-label-sm text-light-on-surface-variant">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="username"
            placeholder="manager@shop.pk"
            className={inputClass}
          />
        </div>
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? "Sending…" : "Send reset code"}
        </button>
      </form>
    </AuthShell>
  );
}

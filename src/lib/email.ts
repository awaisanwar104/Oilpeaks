import "server-only";
import { log } from "@/lib/logger";

/*
  Email sending via Resend (https://resend.com) — a simple HTTPS API, generous
  free tier. Configure in Netlify:
    RESEND_API_KEY = re_xxx
    EMAIL_FROM     = "Oilpeaks <noreply@yourdomain.pk>"   (optional)

  If RESEND_API_KEY isn't set, email features degrade gracefully: signup skips
  verification and password reset tells the user email isn't configured. This
  keeps the app working out of the box and turns on verification once a key is
  added — no code change needed.
*/

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

const FROM = process.env.EMAIL_FROM || "Oilpeaks <onboarding@resend.dev>";

export async function sendEmail(msg: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    log.warn("email_not_configured", { subject: msg.subject });
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }),
    });
    if (!res.ok) {
      log.error("email_send_failed", new Error(`Resend ${res.status}`), { to: msg.to });
      return false;
    }
    log.info("email_sent", { subject: msg.subject });
    return true;
  } catch (e) {
    log.error("email_send_error", e, { to: msg.to });
    return false;
  }
}

/** Branded wrapper for a one-time code email. */
export function otpEmail(code: string, purpose: "signup" | "reset") {
  const title = purpose === "signup" ? "Verify your Oilpeaks account" : "Reset your Oilpeaks password";
  const line =
    purpose === "signup"
      ? "Use this code to finish setting up your shop:"
      : "Use this code to reset your password:";
  const text = `${title}\n\n${line}\n\n${code}\n\nThis code expires in 10 minutes. If you didn't request it, you can ignore this email.`;
  const html = `
  <div style="font-family:system-ui,Segoe UI,Roboto,sans-serif;max-width:440px;margin:0 auto;padding:24px;color:#1a2230">
    <h2 style="margin:0 0 4px;font-size:18px">${title}</h2>
    <p style="margin:0 0 16px;color:#5b6472;font-size:14px">${line}</p>
    <div style="font-size:30px;font-weight:700;letter-spacing:8px;background:#f1f3f6;border-radius:10px;padding:14px;text-align:center">${code}</div>
    <p style="margin:16px 0 0;color:#8a93a3;font-size:12px">This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
    <p style="margin:16px 0 0;color:#8a93a3;font-size:12px">— Oilpeaks</p>
  </div>`;
  return { subject: `${code} — ${title}`, html, text };
}

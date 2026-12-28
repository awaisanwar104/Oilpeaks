import "server-only";
import {
  scryptSync,
  randomBytes,
  timingSafeEqual,
  createHmac,
} from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ensureSchema } from "@/db/ensure-schema";
import { normalizeRole, isManager, type Role } from "@/lib/roles";

const COOKIE = "oilpeaks_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function secret() {
  // Set AUTH_SECRET in production (Netlify env var). Dev gets a stable fallback.
  return (
    process.env.AUTH_SECRET ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "dev-only-insecure-secret-change-me")
  );
}

/* ---------------- password hashing (scrypt) ---------------- */

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [saltHex, hashHex] = stored.split(":");
    if (!saltHex || !hashHex) return false;
    const salt = Buffer.from(saltHex, "hex");
    const expected = Buffer.from(hashHex, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

/* ---------------- signed session token ---------------- */

export type SessionPayload = {
  userId: string;
  shopId: string;
  name: string;
  role: Role;
  exp: number;
};

function b64url(buf: Buffer | string) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function sign(data: string): string {
  return b64url(createHmac("sha256", secret()).update(data).digest());
}

function createToken(p: Omit<SessionPayload, "exp">): string {
  const payload: SessionPayload = {
    ...p,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE,
  };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  if (
    sig.length !== expected.length ||
    !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  )
    return null;
  try {
    const payload = JSON.parse(
      Buffer.from(body.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(),
    ) as SessionPayload;
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
    // Older tokens predate roles — treat a missing/unknown role as manager.
    payload.role = normalizeRole(payload.role);
    return payload;
  } catch {
    return null;
  }
}

/* ---------------- cookie helpers (server actions / route handlers) ---------------- */

export async function startSession(p: Omit<SessionPayload, "exp">) {
  const jar = await cookies();
  jar.set(COOKIE, createToken(p), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE)?.value);
}

/** Returns the signed-in shopId, or redirects to /login. Use in protected
 *  server components, queries and actions. */
export async function requireSession(): Promise<SessionPayload> {
  const s = await getSession();
  if (!s) redirect("/login");
  // Bring an older live database up to date before any query runs, so
  // products-based pages don't crash on a missing column. Best-effort:
  // never let a healing hiccup break an authenticated request.
  try {
    await ensureSchema();
  } catch {
    /* ignore; the query that needs the column will surface any real problem */
  }
  return s;
}

export async function requireShopId(): Promise<string> {
  return (await requireSession()).shopId;
}

/** The signed-in user's role (manager by default). */
export async function getRole(): Promise<Role> {
  return normalizeRole((await getSession())?.role);
}

/** For manager-only pages: redirect staff away to the dashboard. */
export async function requireManagerPage(): Promise<SessionPayload> {
  const s = await requireSession();
  if (!isManager(normalizeRole(s.role))) redirect("/dashboard");
  return s;
}

/** For manager-only server actions: throws so the action returns a clean error. */
export async function assertManager(): Promise<SessionPayload> {
  const s = await requireSession();
  if (!isManager(normalizeRole(s.role))) {
    throw new Error("Only a manager can do this.");
  }
  return s;
}

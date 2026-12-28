import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { getSession } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Oilpeaks — Auto Service POS",
  description:
    "Oilpeaks: fast cloud POS for oil-change, lube, tyre and car-wash shops. Bill in seconds, track vehicles, manage Khata and keep cars coming back.",
};

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  const role = normalizeRole(session?.role);
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        <AppShell userName={session?.name ?? "My Shop"} role={role}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}

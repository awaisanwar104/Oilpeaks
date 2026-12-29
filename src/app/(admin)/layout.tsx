import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "../globals.css";
import { ShieldCheck, LayoutDashboard, Store, Wallet, Megaphone, ArrowLeft } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth";
import { pwaMetadata, pwaViewport } from "@/lib/pwa-metadata";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  ...pwaMetadata,
  title: "Oilpeaks — Platform Admin",
  description: "Oilpeaks platform administration.",
};

export const viewport: Viewport = pwaViewport;

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireSuperAdmin();
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        <div className="min-h-dvh bg-[var(--color-canvas)]">
          <header className="border-b border-[var(--color-line)] bg-[var(--color-ink)] text-white">
            <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5" />
                <span className="text-[15px] font-semibold tracking-tight">Oilpeaks Admin</span>
              </div>
              <nav className="flex items-center gap-1 text-[13px]">
                <Link href="/admin" className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-white/10">
                  <LayoutDashboard className="size-4" /> <span className="hidden sm:inline">Overview</span>
                </Link>
                <Link href="/admin/shops" className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-white/10">
                  <Store className="size-4" /> <span className="hidden sm:inline">Shops</span>
                </Link>
                <Link href="/admin/payments" className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-white/10">
                  <Wallet className="size-4" /> <span className="hidden sm:inline">Payments</span>
                </Link>
                <Link href="/admin/notifications" className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-white/10">
                  <Megaphone className="size-4" /> <span className="hidden sm:inline">Notify</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="ml-1 flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 hover:bg-white/10"
                >
                  <ArrowLeft className="size-4" /> <span className="hidden sm:inline">My shop</span>
                </Link>
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">{children}</main>
        </div>
      </body>
    </html>
  );
}

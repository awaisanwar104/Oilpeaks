import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import { pwaMetadata, pwaViewport } from "@/lib/pwa-metadata";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  ...pwaMetadata,
  title: "Receipt — Oilpeaks",
  description: "Your receipt, powered by Oilpeaks.",
};

export const viewport: Viewport = pwaViewport;

// Public, unauthenticated pages (e.g. shareable receipts). Uses the app's
// compiled Tailwind + token styles, but no app shell and no auth.
export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}

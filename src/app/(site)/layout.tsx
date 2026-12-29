import type { Metadata, Viewport } from "next";
import { tailwindConfigScript } from "./tailwind-config";
import { pwaMetadata, pwaViewport } from "@/lib/pwa-metadata";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";

export const metadata: Metadata = {
  ...pwaMetadata,
  title: "OilPeaks — Oil Change & Lube Shop Management Software",
  description:
    "OilPeaks replaces paper registers and slow retail POS. Look up a vehicle by plate, bill the oil change in seconds, send the invoice on WhatsApp, and track oil stock in real time.",
};

export const viewport: Viewport = pwaViewport;

// Marketing + auth pages. Self-contained Material-3 design system via the
// Tailwind Play CDN + token config below — kept fully separate from the app's
// compiled Tailwind (which lives under the (app) route group).
export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Tailwind Play CDN first, then the token config it reads. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries" />
        <script dangerouslySetInnerHTML={{ __html: tailwindConfigScript }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Source+Code+Pro:wght@500&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
        <style
          dangerouslySetInnerHTML={{
            __html: `.material-symbols-outlined,.material-symbols-rounded,.material-symbols-sharp,.material-icons{display:inline-block;width:1em;height:1em;line-height:1 !important;box-sizing:content-box;overflow:hidden;white-space:nowrap;direction:ltr;vertical-align:middle;}`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col"
      >
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}

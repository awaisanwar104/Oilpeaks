import type { Metadata, Viewport } from "next";

/** Shared PWA bits spread into each route group's metadata/viewport, so the app
 *  is installable from any entry point (login, app, receipts, admin). */
export const pwaMetadata: Metadata = {
  manifest: "/manifest.webmanifest",
  applicationName: "Oilpeaks",
  appleWebApp: {
    capable: true,
    title: "Oilpeaks",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const pwaViewport: Viewport = {
  themeColor: "#4f46e5",
  // Let content extend under the notch / home indicator so safe-area insets work.
  viewportFit: "cover",
};

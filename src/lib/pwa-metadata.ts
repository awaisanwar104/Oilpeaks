import type { Metadata, Viewport } from "next";

// iOS launch screens: a splash PNG per device, matched by an exact media query
// (device-width/height in logical px + pixel ratio + portrait). Without these,
// an installed iOS PWA shows a blank white screen while it loads.
const IOS_DEVICES: [number, number, number][] = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3],
  [414, 896, 2], [414, 896, 3], [390, 844, 3], [393, 852, 3],
  [430, 932, 3], [440, 956, 3], [402, 874, 3],
];
const startupImage = IOS_DEVICES.map(([w, h, r]) => ({
  url: `/splash/splash-${w * r}x${h * r}.png`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
}));

/** Shared PWA bits spread into each route group's metadata/viewport, so the app
 *  is installable from any entry point (login, app, receipts, admin). */
export const pwaMetadata: Metadata = {
  manifest: "/manifest.webmanifest",
  applicationName: "Oilpeaks",
  appleWebApp: {
    capable: true,
    title: "Oilpeaks",
    statusBarStyle: "default",
    startupImage,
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

"use client";

import * as React from "react";
import { Download, X, Share } from "lucide-react";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "oilpeaks_install_dismissed";

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIosSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua);
  const webkit = /WebKit/.test(ua);
  const notOtherBrowser = !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return iOS && webkit && notOtherBrowser;
}

/** A dismissible "install this app" banner. On Android/desktop it uses the
 *  native install prompt; on iOS it shows the manual Add-to-Home-Screen steps
 *  (iOS has no programmatic prompt). Hidden once installed or dismissed. */
export function InstallPrompt() {
  const [deferred, setDeferred] = React.useState<BIPEvent | null>(null);
  const [show, setShow] = React.useState(false);
  const [iosHint, setIosHint] = React.useState(false);

  React.useEffect(() => {
    if (isStandalone()) return;
    try {
      if (localStorage.getItem(DISMISS_KEY)) return;
    } catch {
      /* ignore */
    }

    const onBIP = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onBIP);

    // iOS never fires beforeinstallprompt — show the manual hint instead.
    if (isIosSafari()) {
      setIosHint(true);
      setShow(true);
    }

    const onInstalled = () => dismiss();
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBIP);
      window.removeEventListener("appinstalled", onInstalled);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function dismiss() {
    setShow(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => undefined);
    setDeferred(null);
    dismiss();
  }

  if (!show) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:left-auto sm:right-4 sm:max-w-sm">
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--color-line)] bg-white p-3.5 shadow-lg">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--color-brand-600)] text-white">
          <Download className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-[var(--color-ink)]">Install Oilpeaks</p>
          {iosHint ? (
            <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[12.5px] leading-snug text-[var(--color-ink-soft)]">
              Tap <Share className="inline size-3.5" /> <span className="font-medium">Share</span>, then
              <span className="font-medium">“Add to Home Screen.”</span>
            </p>
          ) : (
            <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--color-ink-soft)]">
              Add it to your home screen for one-tap access, full screen.
            </p>
          )}
          {!iosHint && (
            <button
              onClick={install}
              className="mt-2 rounded-lg bg-[var(--color-brand-600)] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[var(--color-brand-700)]"
            >
              Install
            </button>
          )}
        </div>
        <button
          onClick={dismiss}
          title="Dismiss"
          className="shrink-0 rounded-lg p-1 text-[var(--color-ink-faint)] hover:bg-[#eef0f3]"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

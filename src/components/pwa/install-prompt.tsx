"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua);
  const iPadOs =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return (
    (iOS || iPadOs) &&
    !(window as Window & { MSStream?: unknown }).MSStream
  );
}

function isStandaloneDisplay() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    setIsIOS(isIosDevice());
    setIsStandalone(isStandaloneDisplay());

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowHelp(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (isStandalone) {
    return null;
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }

    setShowHelp((open) => !open);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          void handleInstallClick();
        }}
        className="flex items-center gap-1 border border-charcoal/20 dark:border-alabaster/20 px-2 py-1 text-[11px] text-warm-grey dark:text-alabaster/60 transition-colors duration-200 hover:text-charcoal dark:hover:text-alabaster cursor-pointer"
        aria-label="Install Anekanta"
        title="Install app"
        aria-expanded={showHelp}
      >
        <Download size={14} />
        <span className="hidden sm:inline">Install</span>
      </button>

      {showHelp && (
        <div
          role="dialog"
          aria-label="How to install Anekanta"
          className="absolute right-0 top-full z-50 mt-2 w-64 border border-charcoal/15 bg-alabaster p-3 text-left shadow-sm dark:border-alabaster/20 dark:bg-[#111110]"
        >
          {isIOS ? (
            <p className="text-[12px] leading-relaxed text-charcoal dark:text-alabaster">
              On iPhone or iPad: tap Share, then choose{" "}
              <span className="font-medium">Add to Home Screen</span>.
            </p>
          ) : (
            <p className="text-[12px] leading-relaxed text-charcoal dark:text-alabaster">
              Use your browser menu and choose{" "}
              <span className="font-medium">Install</span> or{" "}
              <span className="font-medium">Add to Home Screen</span>.
            </p>
          )}
          <button
            type="button"
            onClick={() => setShowHelp(false)}
            className="mt-2 text-[11px] text-teal underline-offset-2 hover:underline cursor-pointer"
          >
            Got it
          </button>
        </div>
      )}
    </div>
  );
}

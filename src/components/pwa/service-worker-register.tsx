"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        // Pull the no-intercept SW so existing installs drop the laggy fetch wrapper
        void registration.update();
      } catch {
        // Registration can fail on insecure origins during local http testing.
      }
    };

    void register();
  }, []);

  return null;
}

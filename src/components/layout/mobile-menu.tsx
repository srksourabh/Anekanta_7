"use client";

import { useState } from "react";
import Link from "next/link";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";
import { HeaderControls } from "./header-controls";

interface MobileMenuProps {
  isLoggedIn: boolean;
  showMyDashboard: boolean;
  showSutradharZone: boolean;
  showAdmin: boolean;
}

const linkClass =
  "text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster";

export default function MobileMenu({
  isLoggedIn,
  showMyDashboard,
  showSutradharZone,
  showAdmin,
}: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { locale } = usePreferences();

  function close() {
    setIsOpen(false);
  }

  return (
    <div className="relative lg:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-10 cursor-pointer items-center justify-center text-charcoal dark:text-alabaster"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <line x1="4" y1="4" x2="16" y2="16" />
            <line x1="16" y1="4" x2="4" y2="16" />
          </svg>
        ) : (
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <line x1="3" y1="6" x2="17" y2="6" />
            <line x1="3" y1="10" x2="17" y2="10" />
            <line x1="3" y1="14" x2="17" y2="14" />
          </svg>
        )}
      </button>

      {isOpen && (
        <div className="floating-nav-panel absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[min(20rem,calc(100vw-1.5rem))] border border-white/40 bg-alabaster/90 p-5 shadow-[0_12px_40px_rgba(26,26,26,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-charcoal/80">
          <nav className="flex flex-col gap-3.5" aria-label="Mobile">
            {showMyDashboard && (
              <Link href="/dashboard" onClick={close} className={linkClass}>
                {t(locale, "nav.dashboard")}
              </Link>
            )}
            <Link href="/how-it-works" onClick={close} className={linkClass}>
              {t(locale, "nav.howToUse")}
            </Link>
            <Link href="/topics" onClick={close} className={linkClass}>
              {t(locale, "nav.topics")}
            </Link>
            <Link href="/topics/propose" onClick={close} className={linkClass}>
              {t(locale, "nav.propose")}
            </Link>
            {showSutradharZone && (
              <Link
                href="/sutradhar/dashboard"
                onClick={close}
                className={linkClass}
              >
                {t(locale, "nav.sutradharZone")}
              </Link>
            )}
            {showAdmin && (
              <Link href="/admin" onClick={close} className={linkClass}>
                {t(locale, "nav.admin")}
              </Link>
            )}
            <Link
              href={isLoggedIn ? "/profile" : "/login"}
              onClick={close}
              className="text-sm text-teal transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
            >
              {isLoggedIn ? t(locale, "nav.profile") : t(locale, "nav.signIn")}
            </Link>

            <div className="mt-2 border-t border-charcoal/10 pt-4 dark:border-alabaster/15">
              <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                Preferences
              </p>
              <HeaderControls variant="stack" />
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}

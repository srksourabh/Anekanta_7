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

export default function MobileMenu({
  isLoggedIn,
  showMyDashboard,
  showSutradharZone,
  showAdmin,
}: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { locale } = usePreferences();

  return (
    <div className="relative md:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-10 cursor-pointer items-center justify-center text-charcoal dark:text-alabaster"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <line x1="4" y1="4" x2="16" y2="16" />
            <line x1="16" y1="4" x2="4" y2="16" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <line x1="3" y1="6" x2="17" y2="6" />
            <line x1="3" y1="10" x2="17" y2="10" />
            <line x1="3" y1="14" x2="17" y2="14" />
          </svg>
        )}
      </button>

      {isOpen && (
        <div className="floating-nav-panel absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[min(18rem,calc(100vw-2rem))] border border-white/40 bg-alabaster/80 p-5 shadow-[0_12px_40px_rgba(26,26,26,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-charcoal/70">
          <nav className="flex flex-col gap-4">
            <Link
              href="/how-it-works"
              onClick={() => setIsOpen(false)}
              className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
            >
              {t(locale, "howItWorks.title")}
            </Link>
            <Link
              href="/topics"
              onClick={() => setIsOpen(false)}
              className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
            >
              {t(locale, "nav.topics")}
            </Link>
            <Link
              href="/topics/propose"
              onClick={() => setIsOpen(false)}
              className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
            >
              {t(locale, "nav.propose")}
            </Link>
            {showMyDashboard && (
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
              >
                {t(locale, "nav.dashboard")}
              </Link>
            )}
            {showSutradharZone && (
              <Link
                href="/sutradhar/dashboard"
                onClick={() => setIsOpen(false)}
                className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
              >
                {t(locale, "nav.sutradharZone")}
              </Link>
            )}
            {showAdmin && (
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
              >
                {t(locale, "nav.admin")}
              </Link>
            )}
            <Link
              href={isLoggedIn ? "/profile" : "/login"}
              onClick={() => setIsOpen(false)}
              className="text-sm text-teal transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
            >
              {isLoggedIn ? t(locale, "nav.profile") : t(locale, "nav.signIn")}
            </Link>
            <div className="border-t border-charcoal/10 pt-4 mt-2 dark:border-alabaster/15">
              <HeaderControls />
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

interface NavLinksProps {
  showMyDashboard: boolean;
  showSutradharZone: boolean;
  showAdmin: boolean;
}

const linkClass =
  "whitespace-nowrap text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster";

export function NavLinks({
  showMyDashboard,
  showSutradharZone,
  showAdmin,
}: NavLinksProps) {
  const { locale } = usePreferences();

  return (
    <>
      {showMyDashboard && (
        <Link href="/dashboard" className={linkClass}>
          {t(locale, "nav.dashboard")}
        </Link>
      )}
      <Link href="/how-it-works" className={linkClass}>
        {t(locale, "nav.howToUse")}
      </Link>
      <Link href="/topics" className={linkClass}>
        {t(locale, "nav.topics")}
      </Link>
      <Link href="/topics/propose" className={linkClass}>
        {t(locale, "nav.propose")}
      </Link>
      {showSutradharZone && (
        <Link href="/sutradhar/dashboard" className={linkClass}>
          {t(locale, "nav.sutradharZone")}
        </Link>
      )}
      {showAdmin && (
        <Link href="/admin" className={linkClass}>
          {t(locale, "nav.admin")}
        </Link>
      )}
    </>
  );
}

export function AuthLink({
  isLoggedIn,
  userName,
}: {
  isLoggedIn: boolean;
  userName: string | null;
}) {
  const { locale } = usePreferences();

  if (isLoggedIn) {
    return (
      <Link
        href="/profile"
        className="whitespace-nowrap text-sm text-teal transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
      >
        {userName ?? t(locale, "nav.profile")}
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="whitespace-nowrap text-sm text-teal transition-colors duration-300 hover:text-charcoal dark:hover:text-alabaster"
    >
      {t(locale, "nav.signIn")}
    </Link>
  );
}

"use client";

import Link from "next/link";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

interface NavLinksProps {
  showMyDashboard: boolean;
  showSutradharZone: boolean;
  showAdmin: boolean;
}

export function NavLinks({
  showMyDashboard,
  showSutradharZone,
  showAdmin,
}: NavLinksProps) {
  const { locale } = usePreferences();

  return (
    <>
      <Link
        href="/how-it-works"
        className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
      >
        {t(locale, "howItWorks.title")}
      </Link>
      <Link
        href="/topics"
        className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
      >
        {t(locale, "nav.topics")}
      </Link>
      <Link
        href="/topics/propose"
        className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
      >
        {t(locale, "nav.propose")}
      </Link>
      {showMyDashboard && (
        <Link
          href="/dashboard"
          className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
        >
          {t(locale, "nav.dashboard")}
        </Link>
      )}
      {showSutradharZone && (
        <Link
          href="/sutradhar/dashboard"
          className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
        >
          {t(locale, "nav.sutradharZone")}
        </Link>
      )}
      {showAdmin && (
        <Link
          href="/admin"
          className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
        >
          {t(locale, "nav.admin")}
        </Link>
      )}
    </>
  );
}

export function AuthLink({ isLoggedIn, userName }: { isLoggedIn: boolean; userName: string | null }) {
  const { locale } = usePreferences();

  if (isLoggedIn) {
    return (
      <Link
        href="/profile"
        className="text-sm text-teal transition-colors duration-300 hover:text-charcoal"
      >
        {userName ?? t(locale, "nav.profile")}
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="text-sm text-teal transition-colors duration-300 hover:text-charcoal"
    >
      {t(locale, "nav.signIn")}
    </Link>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

export default function Footer() {
  const { locale } = usePreferences();

  return (
    <footer className="border-t border-charcoal/10 bg-charcoal text-alabaster">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-6 py-16 md:flex-row md:items-start md:justify-between md:px-8 lg:px-16">
        <div>
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt=""
              width={28}
              height={28}
              className="object-contain invert"
            />
            <p className="font-serif text-xl font-semibold">Anekanta</p>
          </div>
          <p className="mt-2 text-sm text-alabaster/60">
            {t(locale, "footer.tagline")}
          </p>
        </div>

        <nav className="flex flex-col gap-3">
          <Link
            href="/topics"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "home.exploreTopics")}
          </Link>
          <Link
            href="/topics/propose"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "home.proposeATopic")}
          </Link>
          <Link
            href="/profile/apply-sutradhar"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "nav.becomeSutradhar")}
          </Link>
        </nav>

        <nav className="flex flex-col gap-3" aria-label={t(locale, "footer.legal")}>
          <Link
            href="/privacy"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.privacy")}
          </Link>
          <Link
            href="/terms"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.terms")}
          </Link>
          <Link
            href="/statutory"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.statutory")}
          </Link>
          <Link
            href="/contact"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.contact")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}

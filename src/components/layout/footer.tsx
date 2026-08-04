"use client";

import Link from "next/link";
import Image from "next/image";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

export default function Footer() {
  const { locale } = usePreferences();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-charcoal/10 bg-charcoal text-alabaster">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-14 md:grid-cols-4 md:px-8 lg:px-16">
        <div className="md:col-span-1">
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
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-alabaster/60">
            {t(locale, "footer.tagline")}
          </p>
          <p className="mt-6 text-xs text-alabaster/40">
            © {year} Anekanta
          </p>
        </div>

        <nav className="flex flex-col gap-3" aria-label={t(locale, "footer.explore")}>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-alabaster/40">
            {t(locale, "footer.explore")}
          </p>
          <Link
            href="/how-it-works"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "nav.howToUse")}
          </Link>
          <Link
            href="/topics"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "home.exploreTopics")}
          </Link>
          <Link
            href="/topics/propose"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "home.proposeATopic")}
          </Link>
          <Link
            href="/profile/apply-sutradhar"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "nav.becomeSutradhar")}
          </Link>
        </nav>

        <nav className="flex flex-col gap-3" aria-label={t(locale, "footer.legal")}>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-alabaster/40">
            {t(locale, "footer.legal")}
          </p>
          <Link
            href="/privacy"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.privacy")}
          </Link>
          <Link
            href="/terms"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.terms")}
          </Link>
          <Link
            href="/statutory"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.statutory")}
          </Link>
          <Link
            href="/contact"
            className="text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            {t(locale, "footer.contact")}
          </Link>
        </nav>

        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-alabaster/40">
            {t(locale, "footer.contact")}
          </p>
          <a
            href="mailto:hello@anekanta.in"
            className="mt-3 inline-block text-sm text-alabaster/70 transition-colors duration-300 hover:text-alabaster"
          >
            hello@anekanta.in
          </a>
          <p className="mt-3 text-xs leading-relaxed text-alabaster/45">
            {t(locale, "footer.contactHint")}
          </p>
        </div>
      </div>
    </footer>
  );
}

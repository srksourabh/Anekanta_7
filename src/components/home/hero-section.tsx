"use client";

import Link from "next/link";
import Image from "next/image";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

export function HeroSection() {
  const { locale } = usePreferences();

  return (
    <div className="flex-1 min-w-0">
      <div className="mb-6">
        <Image
          src="/logo.png"
          alt=""
          width={96}
          height={96}
          className="object-contain opacity-90"
          priority
        />
      </div>
      <h1 className="max-w-2xl font-serif text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
        {t(locale, "home.heroTitle")}
      </h1>
      <p className="mt-6 max-w-prose text-lg leading-relaxed text-warm-grey">
        {t(locale, "home.heroSubtitle")}
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link
          href="/topics"
          className="inline-flex h-12 items-center bg-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-500 hover:bg-teal"
        >
          {t(locale, "home.exploreTopics")}
        </Link>
        <Link
          href="/topics/propose"
          className="inline-flex h-12 items-center border border-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-500 hover:bg-charcoal hover:text-alabaster"
        >
          {t(locale, "home.proposeATopic")}
        </Link>
        <Link
          href="/profile/apply-sutradhar"
          className="inline-flex h-12 items-center text-xs font-medium uppercase tracking-[0.2em] text-teal transition-colors duration-300 hover:text-charcoal"
        >
          {t(locale, "home.applyAsSutradhar")}
        </Link>
      </div>
    </div>
  );
}

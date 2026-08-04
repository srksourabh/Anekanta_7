"use client";

import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

interface LegalSection {
  titleKey: string;
  bodyKey: string;
}

interface LegalPageProps {
  titleKey: string;
  introKey: string;
  sections: LegalSection[];
  footnoteKey?: string;
}

export function LegalPage({
  titleKey,
  introKey,
  sections,
  footnoteKey,
}: LegalPageProps) {
  const { locale } = usePreferences();

  return (
    <article className="mx-auto max-w-[720px] px-6 py-16 md:px-8 lg:px-0">
      <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
        {t(locale, titleKey)}
      </h1>
      <p className="text-sm text-warm-grey mb-10">
        {t(locale, "legal.lastUpdated")}: 2026-08-04
      </p>
      <p className="text-base leading-relaxed text-charcoal mb-10">
        {t(locale, introKey)}
      </p>
      <div className="space-y-8">
        {sections.map((section) => (
          <section key={section.titleKey}>
            <h2 className="font-serif text-xl font-normal text-charcoal mb-3">
              {t(locale, section.titleKey)}
            </h2>
            <p className="text-sm leading-relaxed text-warm-grey">
              {t(locale, section.bodyKey)}
            </p>
          </section>
        ))}
      </div>
      {footnoteKey ? (
        <p className="mt-12 text-xs leading-relaxed text-warm-grey border-t border-charcoal/10 pt-6">
          {t(locale, footnoteKey)}
        </p>
      ) : null}
    </article>
  );
}

export function StatutoryPage() {
  const { locale } = usePreferences();

  const rows: { labelKey: string; valueKey: string }[] = [
    { labelKey: "legal.statutoryEntityLabel", valueKey: "legal.statutoryEntity" },
    { labelKey: "legal.statutoryCinLabel", valueKey: "legal.statutoryCin" },
    { labelKey: "legal.statutoryGstLabel", valueKey: "legal.statutoryGst" },
    { labelKey: "legal.statutoryAddressLabel", valueKey: "legal.statutoryAddress" },
    { labelKey: "legal.statutoryEmailLabel", valueKey: "legal.statutoryEmail" },
  ];

  return (
    <article className="mx-auto max-w-[720px] px-6 py-16 md:px-8 lg:px-0">
      <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
        {t(locale, "legal.statutoryTitle")}
      </h1>
      <p className="text-sm text-warm-grey mb-10">
        {t(locale, "legal.lastUpdated")}: 2026-08-04
      </p>
      <p className="text-base leading-relaxed text-charcoal mb-10">
        {t(locale, "legal.statutoryIntro")}
      </p>
      <dl className="space-y-6 border-t border-charcoal/10 pt-8">
        {rows.map((row) => (
          <div key={row.labelKey}>
            <dt className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-1">
              {t(locale, row.labelKey)}
            </dt>
            <dd className="text-sm text-charcoal">{t(locale, row.valueKey)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-12 text-xs leading-relaxed text-warm-grey border-t border-charcoal/10 pt-6">
        {t(locale, "legal.statutoryNote")}
      </p>
    </article>
  );
}

export function ContactPageContent() {
  const { locale } = usePreferences();

  return (
    <article className="mx-auto max-w-[720px] px-6 py-16 md:px-8 lg:px-0">
      <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
        {t(locale, "legal.contactTitle")}
      </h1>
      <p className="text-base leading-relaxed text-charcoal mb-10">
        {t(locale, "legal.contactIntro")}
      </p>
      <div className="space-y-8">
        <section>
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-2">
            {t(locale, "legal.contactEmailLabel")}
          </h2>
          <a
            href={`mailto:${t(locale, "legal.contactEmail")}`}
            className="text-base text-teal hover:underline"
          >
            {t(locale, "legal.contactEmail")}
          </a>
          <p className="mt-2 text-sm text-warm-grey">
            {t(locale, "legal.contactResponse")}
          </p>
        </section>
        <section>
          <h2 className="font-serif text-xl font-normal text-charcoal mb-3">
            {t(locale, "legal.contactTopicsTitle")}
          </h2>
          <p className="text-sm leading-relaxed text-warm-grey">
            {t(locale, "legal.contactTopicsBody")}
          </p>
        </section>
      </div>
    </article>
  );
}

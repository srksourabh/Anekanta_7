"use client";

import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

export function SectionLabel({ i18nKey }: { i18nKey: string }) {
  const { locale } = usePreferences();

  return (
    <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
      {t(locale, i18nKey)}
    </p>
  );
}

export function EmptyMessage({ i18nKey }: { i18nKey: string }) {
  const { locale } = usePreferences();

  return (
    <p className="text-warm-grey text-sm">{t(locale, i18nKey)}</p>
  );
}

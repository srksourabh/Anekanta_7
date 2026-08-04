import en from "./en.json";
import bn from "./bn.json";

export type Locale = "en" | "bn";

export const LOCALES: Locale[] = ["en", "bn"];

const messages: Record<Locale, typeof en> = { en, bn };

export function t(locale: Locale, key: string): string {
  const keys = key.split(".");
  let result: unknown = messages[locale] ?? messages.en;

  for (const k of keys) {
    if (result && typeof result === "object" && k in result) {
      result = (result as Record<string, unknown>)[k];
    } else {
      let fallback: unknown = messages.en;
      for (const fk of keys) {
        if (fallback && typeof fallback === "object" && fk in fallback) {
          fallback = (fallback as Record<string, unknown>)[fk];
        } else {
          return key;
        }
      }
      return typeof fallback === "string" ? fallback : key;
    }
  }

  return typeof result === "string" ? result : key;
}

export function getLocale(preference?: string): Locale {
  if (preference === "bn" || preference === "en") {
    return preference;
  }
  // Former Hindi preference falls back to English
  return "en";
}

export function nextLocale(current: Locale): Locale {
  const idx = LOCALES.indexOf(current);
  return LOCALES[(idx + 1) % LOCALES.length];
}

export function localeLangAttr(locale: Locale): string {
  if (locale === "bn") return "bn";
  return "en";
}

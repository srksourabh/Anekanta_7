import en from "./en.json";
import hi from "./hi.json";
import bn from "./bn.json";

export type Locale = "en" | "hi" | "bn";

export const LOCALES: Locale[] = ["en", "hi", "bn"];

const messages: Record<Locale, typeof en> = { en, hi, bn };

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
  if (preference === "bn" || preference === "hi" || preference === "en") {
    return preference;
  }
  return "en";
}

export function nextLocale(current: Locale): Locale {
  const idx = LOCALES.indexOf(current);
  return LOCALES[(idx + 1) % LOCALES.length];
}

export function localeLangAttr(locale: Locale): string {
  if (locale === "bn") return "bn";
  if (locale === "hi") return "hi";
  return "en";
}

import en from "./en.json";
import bn from "./bn.json";

export type Locale = "en" | "bn";

const messages: Record<Locale, typeof en> = { en, bn };

export function t(locale: Locale, key: string): string {
  const keys = key.split(".");
  let result: unknown = messages[locale];

  for (const k of keys) {
    if (result && typeof result === "object" && k in result) {
      result = (result as Record<string, unknown>)[k];
    } else {
      return key;
    }
  }

  return typeof result === "string" ? result : key;
}

export function getLocale(preference?: string): Locale {
  return preference === "bn" ? "bn" : "en";
}

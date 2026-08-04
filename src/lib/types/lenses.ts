export interface LensType {
  id: number;
  name_en: string;
  name_bn: string;
  prompt_text_en: string;
  prompt_text_bn: string;
  description_en: string;
  description_bn: string;
  display_order: number;
}

export const LENS_COUNT = 7;

/** Compact admin labels for the seven inclination lenses (by id). */
export const LENS_SHORT_LABELS: Record<number, string> = {
  1: "Agree",
  2: "Disagree",
  3: "Both",
  4: "Complex",
  5: "Agree+C",
  6: "Disagree+C",
  7: "ADC",
};

/** UI locale may include "hi"; lens copy is en/bn only, so non-bn falls back to English. */
export function getLensName(lens: LensType, locale: string): string {
  return locale === "bn" ? lens.name_bn : lens.name_en;
}

export function getLensPrompt(lens: LensType, locale: string): string {
  return locale === "bn" ? lens.prompt_text_bn : lens.prompt_text_en;
}

export function getLensDescription(lens: LensType, locale: string): string {
  return locale === "bn" ? lens.description_bn : lens.description_en;
}

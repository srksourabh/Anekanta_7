import type { Language } from "./roles";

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

export function getLensName(lens: LensType, locale: Language): string {
  return locale === "bn" ? lens.name_bn : lens.name_en;
}

export function getLensPrompt(lens: LensType, locale: Language): string {
  return locale === "bn" ? lens.prompt_text_bn : lens.prompt_text_en;
}

export function getLensDescription(lens: LensType, locale: Language): string {
  return locale === "bn" ? lens.description_bn : lens.description_en;
}

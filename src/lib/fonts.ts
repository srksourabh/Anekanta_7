import {
  Source_Serif_4,
  IBM_Plex_Sans,
  Source_Sans_3,
  Noto_Sans_Bengali,
  Noto_Serif_Bengali,
  Hind_Siliguri,
} from "next/font/google";

export type FontEn = "source-serif" | "ibm-plex" | "source-sans";
export type FontBn = "noto-sans" | "noto-serif" | "hind-siliguri";

export const FONT_EN_OPTIONS: { id: FontEn; label: string }[] = [
  { id: "source-serif", label: "Source Serif 4" },
  { id: "ibm-plex", label: "IBM Plex Sans" },
  { id: "source-sans", label: "Source Sans 3" },
];

export const FONT_BN_OPTIONS: { id: FontBn; label: string }[] = [
  { id: "noto-sans", label: "Noto Sans Bengali" },
  { id: "noto-serif", label: "Noto Serif Bengali" },
  { id: "hind-siliguri", label: "Hind Siliguri" },
];

export const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

export const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-plex",
  display: "swap",
});

export const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

export const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-sans-bn",
  display: "swap",
});

export const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-serif-bn",
  display: "swap",
});

export const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const fontVariablesClassName = [
  sourceSerif.variable,
  ibmPlexSans.variable,
  sourceSans.variable,
  notoSansBengali.variable,
  notoSerifBengali.variable,
  hindSiliguri.variable,
].join(" ");

const FONT_CSS_VAR: Record<FontEn | FontBn, string> = {
  "source-serif": "var(--font-source-serif)",
  "ibm-plex": "var(--font-ibm-plex)",
  "source-sans": "var(--font-source-sans)",
  "noto-sans": "var(--font-noto-sans-bn)",
  "noto-serif": "var(--font-noto-serif-bn)",
  "hind-siliguri": "var(--font-hind-siliguri)",
};

export function resolveFontCssVar(
  locale: "en" | "hi" | "bn",
  fontEn: FontEn,
  fontBn: FontBn,
): string {
  const choice = locale === "bn" ? fontBn : fontEn;
  return FONT_CSS_VAR[choice];
}

export function isFontEn(value: string): value is FontEn {
  return FONT_EN_OPTIONS.some((o) => o.id === value);
}

export function isFontBn(value: string): value is FontBn {
  return FONT_BN_OPTIONS.some((o) => o.id === value);
}

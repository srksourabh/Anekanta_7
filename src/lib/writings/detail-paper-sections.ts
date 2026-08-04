export const DETAIL_PAPER_SECTION_KEYS = [
  "introduction",
  "position",
  "argument",
  "evidence",
  "counterpoints",
  "conclusion",
  "references",
] as const;

export type DetailPaperSectionKey = (typeof DETAIL_PAPER_SECTION_KEYS)[number];

export type DetailPaperSections = Record<DetailPaperSectionKey, string>;

export type SectionLabelLocale = "en" | "bn";

/** English labels (also used when composing source HTML for EN papers). */
export const SECTION_LABELS_EN: Record<DetailPaperSectionKey, string> = {
  introduction: "Introduction",
  position: "Position",
  argument: "Argument",
  evidence: "Evidence",
  counterpoints: "Counterpoints",
  conclusion: "Conclusion",
  references: "References",
};

export const SECTION_LABELS_BN: Record<DetailPaperSectionKey, string> = {
  introduction: "ভূমিকা",
  position: "অবস্থান",
  argument: "যুক্তি",
  evidence: "প্রমাণ",
  counterpoints: "প্রতিযুক্তি",
  conclusion: "উপসংহার",
  references: "তথ্যসূত্র",
};

/** @deprecated Prefer getSectionLabel(key, locale) */
export const SECTION_LABELS = SECTION_LABELS_EN;

export function getSectionLabel(
  key: DetailPaperSectionKey,
  locale: SectionLabelLocale = "en"
): string {
  return locale === "bn" ? SECTION_LABELS_BN[key] : SECTION_LABELS_EN[key];
}

export function emptySections(): DetailPaperSections {
  return {
    introduction: "",
    position: "",
    argument: "",
    evidence: "",
    counterpoints: "",
    conclusion: "",
    references: "",
  };
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
}

/** True when a section has text or embedded media (images are otherwise stripped as "empty"). */
function sectionHasRenderableContent(html: string): boolean {
  const value = html?.trim() ?? "";
  if (!value) return false;
  if (stripHtml(value).length > 0) return true;
  return /<img\b/i.test(value) || /<video\b/i.test(value) || /<iframe\b/i.test(value);
}

export function sectionsFromJson(raw: unknown): DetailPaperSections {
  const base = emptySections();
  if (!raw || typeof raw !== "object") return base;
  const record = raw as Record<string, unknown>;

  for (const key of DETAIL_PAPER_SECTION_KEYS) {
    const value = record[key];
    if (typeof value === "string") base[key] = value;
  }

  // Legacy: merge old "preface" into introduction when introduction is empty
  const legacyPreface = record.preface;
  if (
    typeof legacyPreface === "string" &&
    stripHtml(legacyPreface).length > 0 &&
    stripHtml(base.introduction).length === 0
  ) {
    base.introduction = legacyPreface;
  }

  return base;
}

export function sectionsToJson(sections: DetailPaperSections): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of DETAIL_PAPER_SECTION_KEYS) {
    out[key] = sections[key] ?? "";
  }
  return out;
}

export function composeSectionsHtml(
  sections: DetailPaperSections,
  labelLocale: SectionLabelLocale = "en"
): string {
  return DETAIL_PAPER_SECTION_KEYS.map((key) => {
    const body = sections[key]?.trim();
    if (!body || !sectionHasRenderableContent(body)) return "";
    const label = getSectionLabel(key, labelLocale);
    return `<section data-section="${key}"><h2>${label}</h2>${body}</section>`;
  })
    .filter(Boolean)
    .join("\n");
}

/**
 * Re-label section headings in already-composed HTML using data-section attributes.
 * Falls back to original HTML when no section markers are present.
 */
export function relabelSectionsHtml(
  html: string,
  labelLocale: SectionLabelLocale
): string {
  if (!html || !html.includes("data-section=")) return html;
  let result = html;
  for (const key of DETAIL_PAPER_SECTION_KEYS) {
    const label = getSectionLabel(key, labelLocale);
    const pattern = new RegExp(
      `(<section[^>]*data-section=["']${key}["'][^>]*>\\s*<h2[^>]*>)([\\s\\S]*?)(</h2>)`,
      "gi"
    );
    result = result.replace(pattern, `$1${label}$3`);
  }
  return result;
}

export function hasSectionContent(sections: DetailPaperSections): boolean {
  return DETAIL_PAPER_SECTION_KEYS.some((key) =>
    sectionHasRenderableContent(sections[key] ?? "")
  );
}

export function composePlainText(
  sections: DetailPaperSections,
  labelLocale: SectionLabelLocale = "en"
): string {
  return DETAIL_PAPER_SECTION_KEYS.map((key) => {
    const text = stripHtml(sections[key] ?? "");
    if (!text) return "";
    return `${getSectionLabel(key, labelLocale)}:\n${text}`;
  })
    .filter(Boolean)
    .join("\n\n");
}

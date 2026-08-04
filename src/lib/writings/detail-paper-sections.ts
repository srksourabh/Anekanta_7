export const DETAIL_PAPER_SECTION_KEYS = [
  "preface",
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

export const SECTION_LABELS: Record<DetailPaperSectionKey, string> = {
  preface: "Preface",
  introduction: "Introduction",
  position: "Position",
  argument: "Argument",
  evidence: "Evidence",
  counterpoints: "Counterpoints",
  conclusion: "Conclusion",
  references: "References",
};

export function emptySections(): DetailPaperSections {
  return {
    preface: "",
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

export function sectionsFromJson(raw: unknown): DetailPaperSections {
  const base = emptySections();
  if (!raw || typeof raw !== "object") return base;
  for (const key of DETAIL_PAPER_SECTION_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "string") base[key] = value;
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

export function composeSectionsHtml(sections: DetailPaperSections): string {
  return DETAIL_PAPER_SECTION_KEYS.map((key) => {
    const body = sections[key]?.trim();
    if (!body || stripHtml(body).length === 0) return "";
    const label = SECTION_LABELS[key];
    return `<section data-section="${key}"><h2>${label}</h2>${body}</section>`;
  })
    .filter(Boolean)
    .join("\n");
}

export function hasSectionContent(sections: DetailPaperSections): boolean {
  return DETAIL_PAPER_SECTION_KEYS.some((key) => stripHtml(sections[key] ?? "").length > 0);
}

export function composePlainText(sections: DetailPaperSections): string {
  return DETAIL_PAPER_SECTION_KEYS.map((key) => {
    const text = stripHtml(sections[key] ?? "");
    if (!text) return "";
    return `${SECTION_LABELS[key]}:\n${text}`;
  })
    .filter(Boolean)
    .join("\n\n");
}

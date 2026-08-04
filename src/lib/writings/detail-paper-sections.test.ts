import { describe, expect, it } from "vitest";
import {
  composeSectionsHtml,
  emptySections,
  hasSectionContent,
} from "./detail-paper-sections";

describe("detail paper image sections", () => {
  it("keeps image-only sections when composing body HTML", () => {
    const sections = emptySections();
    sections.evidence =
      '<img class="max-w-full h-auto my-4" src="https://example.supabase.co/storage/v1/object/public/writing-assets/u/a.jpeg">';

    expect(hasSectionContent(sections)).toBe(true);

    const html = composeSectionsHtml(sections, "en");
    expect(html).toContain('data-section="evidence"');
    expect(html).toContain(
      "https://example.supabase.co/storage/v1/object/public/writing-assets/u/a.jpeg"
    );
  });
});

import { describe, expect, it } from "vitest";
import {
  canAcceptContributions,
  isTopicInClosing,
  isTopicPubliclyListed,
  isTopicPubliclyReadable,
} from "./lifecycle";
import {
  buildCitationIndex,
  buildComprehensiveDocument,
} from "./comprehensive-document";

describe("topic lifecycle", () => {
  const now = new Date("2026-08-04T12:00:00.000Z");

  it("hides expired active topics from public lists", () => {
    const topic = {
      status: "active" as const,
      end_date: "2026-08-01T00:00:00.000Z",
    };
    expect(isTopicPubliclyListed(topic, now)).toBe(false);
    expect(isTopicPubliclyReadable(topic, now)).toBe(false);
    expect(isTopicInClosing(topic, now)).toBe(true);
    expect(canAcceptContributions(topic, now)).toBe(false);
  });

  it("keeps archived topics public", () => {
    const topic = {
      status: "archived" as const,
      end_date: "2026-08-01T00:00:00.000Z",
    };
    expect(isTopicPubliclyReadable(topic, now)).toBe(true);
    expect(isTopicInClosing(topic, now)).toBe(false);
  });
});

describe("comprehensive document", () => {
  it("builds citations for statements and detail papers", () => {
    const source = {
      lenses: [{ id: 1, name: "Agree" }],
      statements: [
        {
          id: "st1",
          lensTypeId: 1,
          shortText: "I agree for reasons.",
          isFeatured: true,
          authorName: "Ada",
          authorId: "u1",
          writing: {
            id: "w1",
            title: "Long form",
            authorId: "u1",
            url: "/topics/demo/repository/u1/w1",
          },
        },
      ],
    };

    const citations = buildCitationIndex(source, "demo");
    expect(citations.map((c) => c.key)).toEqual(["S1", "W1"]);
    expect(citations[0]?.featured).toBe(true);

    const html = buildComprehensiveDocument({
      title: "Demo",
      centralQuestion: "Why?",
      framingNote: null,
      closingNarrative: "Closing thoughts.",
      source,
      citations,
      aiOverview: "<p>Overview [S1]</p>",
    });

    expect(html).toContain("Featured (diamond)");
    expect(html).toContain("[S1]");
    expect(html).toContain("/topics/demo/repository/u1/w1");
    expect(html).toContain("Closing thoughts.");
  });
});

"use server";

export interface ModerationVerdict {
  passed: boolean;
  reason: string | null;
  categories: string[];
}

const BLOCKED_CATEGORIES = [
  "personal_attack",
  "hatred",
  "communal_hatred",
  "discrimination",
  "racism",
  "adult",
  "spam",
] as const;

async function callGeminiModeration(text: string): Promise<ModerationVerdict> {
  const apiKey =
    process.env.GOOGLE_AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_TRANSLATE_API_KEY;

  if (!apiKey) {
    // Lenient fallback when AI is not configured — allow post
    return { passed: true, reason: null, categories: [] };
  }

  const model = process.env.GOOGLE_AI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const prompt = `You are a content moderator for Anekanta, a thoughtful dialogue platform. Review the following user contribution.

Apply a LENIENT-MODERATE standard: allow strong disagreement, criticism of ideas, and passionate advocacy. Only block clear violations.

Block ONLY if the text contains:
- personal_attack: direct insults, name-calling, or attacks on a person (not their ideas)
- hatred: incitement of hatred toward a group or individual
- communal_hatred: religious/ethnic/communal hate or violence incitement
- discrimination: demeaning a protected group
- racism: racist slurs or dehumanization
- adult: explicit sexual content unrelated to the topic
- spam: gibberish, ads, or off-topic promotional junk

Respond with JSON only, no markdown:
{"passed": true|false, "categories": ["category"], "reason": "one sentence for the author if blocked, else empty string"}

Text to review:
"""
${text.slice(0, 12000)}
"""`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 512 },
    }),
  });

  if (!response.ok) {
    // Fail open on API errors to avoid blocking legitimate posts
    return { passed: true, reason: null, categories: [] };
  }

  const json = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };

  const raw =
    json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";

  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    return { passed: true, reason: null, categories: [] };
  }

  try {
    const parsed = JSON.parse(match[0]) as {
      passed?: boolean;
      categories?: string[];
      reason?: string;
    };
    const categories = (parsed.categories ?? []).filter((c) =>
      BLOCKED_CATEGORIES.includes(c as (typeof BLOCKED_CATEGORIES)[number])
    );
    const passed = parsed.passed !== false && categories.length === 0;
    return {
      passed,
      reason: passed ? null : (parsed.reason?.trim() || "Please revise your contribution and try again."),
      categories,
    };
  } catch {
    return { passed: true, reason: null, categories: [] };
  }
}

export async function moderateContributionText(text: string): Promise<ModerationVerdict> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { passed: false, reason: "Contribution cannot be empty.", categories: [] };
  }
  return callGeminiModeration(trimmed);
}

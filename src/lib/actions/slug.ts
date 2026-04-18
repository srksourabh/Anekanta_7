/**
 * Generates a URL-safe slug from a title string.
 * Appends a 4-character random suffix to avoid collisions.
 * Example: "Is AI Good?" → "is-ai-good-a3f2"
 */
export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")   // remove special characters except hyphens
    .replace(/\s+/g, "-")       // spaces to hyphens
    .replace(/-+/g, "-")        // collapse multiple hyphens
    .replace(/^-|-$/g, "");     // trim leading/trailing hyphens

  const suffix = Math.random().toString(36).slice(2, 6); // 4-char alphanumeric
  return `${base}-${suffix}`;
}

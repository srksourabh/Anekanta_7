/** Canonical production origin. Apex `anekanta.org` 308-redirects to `www`. */
export const DEFAULT_SITE_URL = "https://www.anekanta.org";

export const SITE_NAME = "Anekanta";

export const SITE_TAGLINE = "Structured Dialogue Platform";

export const DEFAULT_DESCRIPTION =
  "Explore meaningful topics through seven viewpoints. Anekanta is a structured dialogue platform that goes beyond two sides.";

export const CONTACT_EMAIL = "hello@anekanta.in";

/**
 * Absolute site origin for metadata, sitemap, and canonicals.
 * Always uses the production www host so Google never indexes preview/localhost URLs.
 * Apex `anekanta.org` permanently redirects to `www.anekanta.org`.
 */
export function getSiteUrl(): string {
  return DEFAULT_SITE_URL;
}

export function absoluteUrl(path = "/"): string {
  const base = getSiteUrl();
  if (!path || path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export const noIndexRobots = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
} as const;

import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/dashboard",
          "/notifications",
          "/profile/",
          "/sutradhar/",
          "/login",
          "/signup",
          "/callback",
          "/topics/propose",
          "/topics/*/contribute",
          "/topics/*/write",
        ],
      },
      // Allow major AI search crawlers (citation)
      {
        userAgent: "GPTBot",
        allow: "/",
        disallow: ["/admin/", "/dashboard", "/notifications", "/profile/", "/sutradhar/"],
      },
      {
        userAgent: "ChatGPT-User",
        allow: "/",
      },
      {
        userAgent: "PerplexityBot",
        allow: "/",
      },
      {
        userAgent: "ClaudeBot",
        allow: "/",
      },
      {
        userAgent: "Google-Extended",
        allow: "/",
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

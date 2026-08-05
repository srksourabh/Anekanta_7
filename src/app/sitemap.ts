import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { isTopicPubliclyReadable } from "@/lib/topics/lifecycle";
import { absoluteUrl, getSiteUrl } from "@/lib/seo";
import type { TopicStatus } from "@/lib/types/roles";

export const revalidate = 3600;

type TopicRow = {
  slug: string;
  status: TopicStatus;
  end_date: string | null;
  updated_at: string;
  created_at: string;
};

async function getPublicTopicEntries(): Promise<MetadataRoute.Sitemap> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  const supabase = createClient(url, key);
  const { data, error } = await supabase
    .from("topics")
    .select("slug, status, end_date, updated_at, created_at")
    .in("status", ["active", "archived"])
    .order("updated_at", { ascending: false });

  if (error || !data) return [];

  return (data as TopicRow[])
    .filter((topic) => isTopicPubliclyReadable(topic))
    .map((topic) => ({
      url: absoluteUrl(`/topics/${topic.slug}`).replace(/\/$/, ""),
      lastModified: new Date(topic.updated_at || topic.created_at),
      changeFrequency: topic.status === "active" ? ("daily" as const) : ("monthly" as const),
      priority: topic.status === "active" ? 0.8 : 0.6,
    }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/how-it-works`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/topics`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/statutory`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const topics = await getPublicTopicEntries();
  return [...staticPages, ...topics];
}

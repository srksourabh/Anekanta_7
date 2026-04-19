import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug } from "@/lib/actions/topics";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ slug: string; userId: string }>;
}

interface WritingRow {
  id: string;
  title: string;
  language: string;
  content_format: string;
  allow_publish: boolean;
  allow_translate: boolean;
  created_at: string;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTopicBySlug(slug);

  if (!result.data) {
    return { title: "Topic not found — Anekanta" };
  }

  return {
    title: `Drashta Repository — ${result.data.topic.title} — Anekanta`,
    description: `Long-form writings contributed to: ${result.data.topic.central_question}`,
  };
}

export default async function RepositoryPage({ params }: PageProps) {
  const { slug, userId } = await params;

  // Fetch topic
  const topicResult = await getTopicBySlug(slug);
  if (!topicResult.data) {
    notFound();
  }

  const { topic } = topicResult.data;

  const supabase = await createClient();

  // Fetch contributor profile
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, name, profession")
    .eq("id", userId)
    .single();

  if (profileError || !profile) {
    notFound();
  }

  // Fetch published writings for this contributor on this topic
  const { data: writings, error: writingsError } = await supabase
    .from("drashta_writings")
    .select("id, title, language, content_format, allow_publish, allow_translate, created_at")
    .eq("topic_id", topic.id)
    .eq("author_id", userId)
    .eq("allow_publish", true)
    .order("created_at", { ascending: false });

  if (writingsError) {
    // Treat fetch errors as empty rather than crashing the page
  }

  const publishedWritings: WritingRow[] = (writings ?? []) as WritingRow[];

  const formatLabel: Record<string, string> = {
    rich_text: "Essay",
    markdown: "Markdown",
    pdf: "PDF",
  };

  const languageLabel: Record<string, string> = {
    en: "English",
    bn: "Bengali",
  };

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      {/* Back link */}
      <Link
        href={`/topics/${slug}`}
        className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey hover:text-teal transition-colors duration-200 block mb-10"
      >
        ← Back to {topic.title}
      </Link>

      {/* Page header */}
      <div className="mb-12 border-b border-charcoal/15 pb-8">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-2">
          Drashta Repository
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal mb-1">
          {profile.name as string}
        </h1>
        {profile.profession && (
          <p className="text-warm-grey text-sm">{profile.profession as string}</p>
        )}
        <p className="text-warm-grey text-base mt-4 max-w-[65ch]">
          Writings contributed to: <em>{topic.title}</em>
        </p>
      </div>

      {/* Writings list */}
      {publishedWritings.length === 0 ? (
        <p className="text-warm-grey text-base">
          This contributor has not published any long-form writings for this topic.
        </p>
      ) : (
        <ul className="divide-y divide-charcoal/10">
          {publishedWritings.map((writing) => {
            const date = new Date(writing.created_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            });

            return (
              <li key={writing.id} className="py-8">
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="font-serif text-xl font-normal text-charcoal leading-snug">
                      {writing.title}
                    </h2>
                    <div className="flex items-center gap-3 shrink-0 mt-1">
                      <span className="text-xs font-medium uppercase tracking-[0.1em] text-warm-grey border border-charcoal/15 px-2 py-0.5">
                        {languageLabel[writing.language] ?? writing.language}
                      </span>
                      <span className="text-xs font-medium uppercase tracking-[0.1em] text-warm-grey border border-charcoal/15 px-2 py-0.5">
                        {formatLabel[writing.content_format] ?? writing.content_format}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <time
                      dateTime={writing.created_at}
                      className="text-xs text-warm-grey"
                    >
                      {date}
                    </time>
                    {writing.allow_translate && (
                      <span className="text-xs text-warm-grey">· Open to translation</span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

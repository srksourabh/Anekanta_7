import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug } from "@/lib/actions/topics";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ slug: string; userId: string }>;
}

interface JourneyEntry {
  id: string;
  lens_type_id: number;
  short_text: string;
  source_language: string;
  created_at: string;
  updated_at: string;
  lens_name: string;
  writing_id: string | null;
  writing_title: string | null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTopicBySlug(slug);
  if (!result.data) {
    return { title: "Topic not found — Anekanta" };
  }
  return {
    title: `Perspective Journey — ${result.data.topic.title} — Anekanta`,
  };
}

export default async function JourneyPage({ params }: PageProps) {
  const { slug, userId } = await params;

  const topicResult = await getTopicBySlug(slug);
  if (!topicResult.data) {
    notFound();
  }

  const { topic } = topicResult.data;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, profession")
    .eq("id", userId)
    .single();

  if (!profile) {
    notFound();
  }

  const { data: statements } = await supabase
    .from("statements")
    .select("id, lens_type_id, short_text, source_language, created_at, updated_at")
    .eq("topic_id", topic.id)
    .eq("author_id", userId)
    .eq("status", "visible")
    .order("created_at", { ascending: true });

  const statementIds = (statements ?? []).map((s) => s.id as string);
  const linkMap = new Map<string, { writing_id: string; title: string }>();

  if (statementIds.length > 0) {
    const { data: links } = await supabase
      .from("statement_writing_links")
      .select("statement_id, writing_id, drashta_writings(title)")
      .in("statement_id", statementIds);

    for (const link of links ?? []) {
      const writing = Array.isArray(link.drashta_writings)
        ? link.drashta_writings[0]
        : link.drashta_writings;
      if (writing) {
        linkMap.set(link.statement_id as string, {
          writing_id: link.writing_id as string,
          title: writing.title as string,
        });
      }
    }
  }

  const { data: lenses } = await supabase.from("lens_types").select("id, name_en");
  const lensMap = new Map(
    (lenses ?? []).map((l) => [l.id as number, l.name_en as string])
  );

  const entries: JourneyEntry[] = (statements ?? []).map((s) => {
    const linked = linkMap.get(s.id as string);
    return {
      id: s.id as string,
      lens_type_id: s.lens_type_id as number,
      short_text: s.short_text as string,
      source_language: s.source_language as string,
      created_at: s.created_at as string,
      updated_at: s.updated_at as string,
      lens_name: lensMap.get(s.lens_type_id as number) ?? "Lens",
      writing_id: linked?.writing_id ?? null,
      writing_title: linked?.title ?? null,
    };
  });

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <Link
        href={`/topics/${slug}`}
        className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey hover:text-teal transition-colors duration-200 block mb-10"
      >
        ← Back to {topic.title}
      </Link>

      <header className="mb-12 border-b border-charcoal/15 pb-8">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-2">
          Chronological Journey
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal mb-1">
          {profile.name as string}
        </h1>
        {profile.profession && (
          <p className="text-warm-grey text-sm">{profile.profession as string}</p>
        )}
        <p className="text-warm-grey text-base mt-4 max-w-[65ch]">
          How this Drashta&apos;s thinking evolved on: <em>{topic.title}</em>
        </p>
      </header>

      {entries.length === 0 ? (
        <p className="text-warm-grey">No visible contributions yet.</p>
      ) : (
        <ol className="relative border-l border-charcoal/15 ml-3">
          {entries.map((entry, index) => {
            const date = new Date(entry.created_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            });
            const updated =
              entry.updated_at !== entry.created_at
                ? new Date(entry.updated_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : null;

            return (
              <li key={entry.id} className="mb-10 ml-8 relative">
                <span className="absolute -left-[1.35rem] top-1 flex h-5 w-5 items-center justify-center rounded-full border border-teal bg-alabaster text-[10px] text-teal">
                  {index + 1}
                </span>

                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <span className="text-xs font-medium uppercase tracking-[0.15em] text-teal">
                    {entry.lens_name}
                  </span>
                  <time dateTime={entry.created_at} className="text-xs text-warm-grey">
                    {date}
                  </time>
                  {updated && (
                    <span className="text-xs text-warm-grey">· updated {updated}</span>
                  )}
                  <span className="text-xs text-warm-grey uppercase">
                    {entry.source_language === "bn" ? "BN" : "EN"}
                  </span>
                </div>

                <p className="content-font text-base text-charcoal leading-relaxed mb-3 max-w-[65ch]">
                  {entry.short_text}
                </p>

                <div className="flex gap-4">
                  {entry.writing_id ? (
                    <Link
                      href={`/topics/${slug}/repository/${userId}/${entry.writing_id}`}
                      className="text-xs text-teal hover:underline"
                    >
                      Read Detail Paper{entry.writing_title ? `: ${entry.writing_title}` : ""}
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-12 pt-8 border-t border-charcoal/15 flex gap-4">
        <Link
          href={`/topics/${slug}/repository/${userId}`}
          className="text-xs font-medium uppercase tracking-[0.15em] text-teal hover:underline"
        >
          Full repository
        </Link>
      </div>
    </main>
  );
}

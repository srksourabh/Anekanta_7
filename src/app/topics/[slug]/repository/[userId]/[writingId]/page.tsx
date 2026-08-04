import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug } from "@/lib/actions/topics";
import type { Metadata } from "next";
import {
  composeSectionsHtml,
  hasSectionContent,
  relabelSectionsHtml,
  sectionsFromJson,
} from "@/lib/writings/detail-paper-sections";

interface PageProps {
  params: Promise<{ slug: string; userId: string; writingId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { writingId } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("drashta_writings")
    .select("title")
    .eq("id", writingId)
    .single();

  return {
    title: data?.title
      ? `${data.title as string} — Anekanta`
      : "Detail Paper — Anekanta",
  };
}

export default async function WritingReaderPage({ params }: PageProps) {
  const { slug, userId, writingId } = await params;

  const topicResult = await getTopicBySlug(slug);
  if (!topicResult.data) {
    notFound();
  }

  const { topic } = topicResult.data;
  const supabase = await createClient();

  const [{ data: profile }, { data: writing, error: writingError }] = await Promise.all([
    supabase.from("profiles").select("id, name, profession").eq("id", userId).single(),
    supabase
      .from("drashta_writings")
      .select("*")
      .eq("id", writingId)
      .eq("topic_id", topic.id)
      .eq("author_id", userId)
      .single(),
  ]);

  if (!profile || writingError || !writing) {
    notFound();
  }

  const { data: auth } = await supabase.auth.getUser();
  const isAuthor = auth.user?.id === writing.author_id;
  if (!writing.allow_publish && !isAuthor) {
    notFound();
  }

  const sourceLang = writing.language === "bn" ? "bn" : "en";
  const targetLang = sourceLang === "bn" ? "en" : "bn";
  const languageLabel = sourceLang === "bn" ? "Bengali" : "English";
  const targetLabel = targetLang === "bn" ? "Bengali" : "English";
  const date = new Date(writing.created_at as string).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Prefer sections_json so embedded images survive even if body_text was composed without them
  const sectionData = sectionsFromJson(writing.sections_json);
  const storedBody = (writing.body_text as string) ?? "";
  const rebuiltFromSections =
    writing.content_format !== "pdf" &&
    writing.content_format !== "docx" &&
    hasSectionContent(sectionData)
      ? composeSectionsHtml(sectionData, sourceLang)
      : "";
  const sourceRaw = rebuiltFromSections || storedBody;
  const sourceHtml = relabelSectionsHtml(sourceRaw, sourceLang);
  const translationHtml = writing.translated_body_text
    ? relabelSectionsHtml(writing.translated_body_text as string, targetLang)
    : null;
  const fileUrl =
    typeof writing.file_url === "string" && writing.file_url.trim()
      ? writing.file_url.trim()
      : null;
  const fileLabel =
    writing.content_format === "docx"
      ? "View uploaded DOCX"
      : writing.content_format === "pdf"
        ? "View uploaded PDF"
        : "View uploaded document";

  const { data: statementLink } = await supabase
    .from("statement_writing_links")
    .select("statement_id")
    .eq("writing_id", writingId)
    .maybeSingle();

  const editHref = statementLink?.statement_id
    ? `/topics/${slug}/write?statement=${statementLink.statement_id}`
    : `/topics/${slug}/contribute`;

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <Link
        href={`/topics/${slug}/repository/${userId}`}
        className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey hover:text-teal transition-colors duration-200 block mb-10"
      >
        ← Back to repository
      </Link>

      <header className="mb-12 border-b border-charcoal/15 pb-8">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-2">
          Detail Paper · {topic.title}
        </span>
        <h1 className="font-serif text-3xl md:text-4xl font-normal text-charcoal mb-4 max-w-[65ch]">
          {writing.title as string}
        </h1>
        <div className="flex flex-wrap items-center gap-4 text-sm text-warm-grey">
          <span className="text-charcoal font-medium">{profile.name as string}</span>
          {profile.profession && <span>{profile.profession as string}</span>}
          <time dateTime={writing.created_at as string}>{date}</time>
          <span className="uppercase tracking-wide text-xs border border-charcoal/15 px-2 py-0.5">
            {languageLabel}
          </span>
          {!writing.allow_publish && (
            <span className="uppercase tracking-wide text-xs border border-teal text-teal px-2 py-0.5">
              Draft
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <article>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-4">
            {sourceLang === "bn" ? "Source (Bengali)" : "Source (English)"}
          </span>
          {fileUrl && (
            <p className="mb-6">
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-teal underline hover:text-charcoal"
              >
                {fileLabel}
              </a>
            </p>
          )}
          {sourceHtml ? (
            <div
              className="writing-body content-font text-charcoal"
              dangerouslySetInnerHTML={{ __html: sourceHtml }}
            />
          ) : !fileUrl ? (
            <p className="text-sm text-warm-grey">No content saved for this paper yet.</p>
          ) : null}
        </article>

        {translationHtml ? (
          <aside>
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-4">
              {targetLang === "bn" ? "Translation (Bengali)" : "Translation (English)"}
              {writing.is_auto_translated ? " · auto" : ""}
            </span>
            <div
              className="writing-body content-font text-charcoal"
              dangerouslySetInnerHTML={{ __html: translationHtml }}
            />
          </aside>
        ) : (
          <aside className="text-sm text-warm-grey">
            No translation saved for this paper yet.
          </aside>
        )}
      </div>

      {isAuthor && topic.status === "active" && (
        <div className="mt-12 pt-8 border-t border-charcoal/15">
          <Link
            href={editHref}
            className="inline-flex h-12 items-center border border-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:bg-taupe"
          >
            Edit Detail Paper
          </Link>
        </div>
      )}
    </main>
  );
}

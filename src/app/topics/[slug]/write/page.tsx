import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug, getLensTypes } from "@/lib/actions/topics";
import { getUserStatements } from "@/lib/actions/statements";
import { getUserWritingForTopic, getWritingById } from "@/lib/actions/writings";
import { sectionsFromJson } from "@/lib/writings/detail-paper-sections";
import { DetailPaperForm } from "@/components/editor/detail-paper-form";
import type { Metadata } from "next";
import type { Language } from "@/lib/types/roles";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    lens?: string;
    note?: string;
    statement?: string;
    lang?: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTopicBySlug(slug);

  if (!result.data) {
    return { title: "Topic not found — Anekanta" };
  }

  return {
    title: `Write in Detail — ${result.data.topic.title} — Anekanta`,
    description: `Compose a Detail Paper for: ${result.data.topic.central_question}`,
  };
}

export default async function WriteDetailPaperPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  const topicResult = await getTopicBySlug(slug);
  if (!topicResult.data) {
    if (topicResult.error?.includes("private closing")) {
      return (
        <main className="max-w-[680px] mx-auto px-6 md:px-12 py-16">
          <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
            Topic in private closing
          </h1>
          <p className="text-warm-grey text-base leading-relaxed">
            This topic has expired and is only visible to its Sutradhar until published
            to the archive.
          </p>
        </main>
      );
    }
    notFound();
  }

  const { topic } = topicResult.data;

  const contributionsOpen =
    topic.status === "active" &&
    (!topic.end_date || new Date(topic.end_date).getTime() > Date.now());

  if (!contributionsOpen) {
    return (
      <main className="max-w-[680px] mx-auto px-6 md:px-12 py-16">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
          {topic.title}
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
          Contributions are closed
        </h1>
        <p className="text-warm-grey text-base leading-relaxed">
          This topic is no longer accepting Detail Papers.
        </p>
      </main>
    );
  }

  const lensResult = await getLensTypes();
  const lenses = lensResult.data ?? [];

  const [stmtResult] = await Promise.all([
    getUserStatements(topic.id),
  ]);

  const existingStatements = stmtResult.data ?? [];
  const queryStatementId = query.statement ?? null;
  const queryLensId = query.lens ? Number(query.lens) : null;

  const matchedStatement =
    (queryStatementId
      ? existingStatements.find((s) => s.id === queryStatementId)
      : null) ??
    (queryLensId
      ? existingStatements.find((s) => s.lens_type_id === queryLensId)
      : null) ??
    null;

  let existingWriting = null;
  if (matchedStatement) {
    const { data: linkWriting } = await supabase
      .from("statement_writing_links")
      .select("writing_id")
      .eq("statement_id", matchedStatement.id)
      .maybeSingle();
    if (linkWriting?.writing_id) {
      const w = await getWritingById(linkWriting.writing_id as string);
      existingWriting = w.data;
    }
  } else {
    const w = await getUserWritingForTopic(topic.id);
    existingWriting = w.data;
  }

  const initialLensId =
    matchedStatement?.lens_type_id ??
    (queryLensId && !Number.isNaN(queryLensId) ? queryLensId : null);

  const initialLanguage = (query.lang === "bn" || query.lang === "en"
    ? query.lang
    : existingWriting?.language ??
      matchedStatement?.source_language ??
      "en") as Language;

  const initialSections = existingWriting?.sections_json
    ? sectionsFromJson(existingWriting.sections_json)
    : sectionsFromJson(null);

  const noteFromQuery = query.note ? decodeURIComponent(query.note) : "";
  const initialShortNote = matchedStatement?.short_text ?? noteFromQuery;

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <DetailPaperForm
        topicId={topic.id}
        topicSlug={slug}
        topicTitle={topic.title}
        lenses={lenses}
        initialLensId={initialLensId && !Number.isNaN(initialLensId) ? initialLensId : null}
        initialShortNote={initialShortNote}
        hideShortNote={Boolean(noteFromQuery || matchedStatement?.short_text)}
        initialLanguage={initialLanguage}
        initialWritingId={existingWriting?.id ?? null}
        initialStatementId={matchedStatement?.id ?? null}
        initialTitle={existingWriting?.title ?? ""}
        initialSections={initialSections}
        initialTranslatedBody={existingWriting?.translated_body_text ?? ""}
        initialFileUrl={(existingWriting as { file_url?: string | null })?.file_url ?? null}
        initialContentFormat={existingWriting?.content_format ?? null}
      />
    </main>
  );
}

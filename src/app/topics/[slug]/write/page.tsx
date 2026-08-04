import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug, getLensTypes } from "@/lib/actions/topics";
import { getUserStatement } from "@/lib/actions/statements";
import { getUserWritingForTopic } from "@/lib/actions/writings";
import { DetailPaperForm } from "@/components/editor/detail-paper-form";
import type { Metadata } from "next";
import type { Language } from "@/lib/types/roles";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    lens?: string;
    note?: string;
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

  const [stmtResult, writingResult] = await Promise.all([
    getUserStatement(topic.id),
    getUserWritingForTopic(topic.id),
  ]);

  const existingStatement = stmtResult.data;
  const existingWriting = writingResult.data;

  const queryLensId = query.lens ? Number(query.lens) : null;
  const initialLensId =
    existingWriting || existingStatement
      ? existingStatement?.lens_type_id ?? queryLensId
      : queryLensId && !Number.isNaN(queryLensId)
        ? queryLensId
        : null;

  const initialLanguage = (query.lang === "bn" || query.lang === "en"
    ? query.lang
    : existingWriting?.language ??
      existingStatement?.source_language ??
      "en") as Language;

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <DetailPaperForm
        topicId={topic.id}
        topicSlug={slug}
        topicTitle={topic.title}
        lenses={lenses}
        initialLensId={initialLensId}
        initialShortNote={
          existingStatement?.short_text ??
          (query.note ? decodeURIComponent(query.note) : "")
        }
        initialLanguage={initialLanguage}
        initialWritingId={existingWriting?.id ?? null}
        initialStatementId={
          existingWriting?.statement_id ?? existingStatement?.id ?? null
        }
        initialTitle={existingWriting?.title ?? ""}
        initialBody={existingWriting?.body_text ?? ""}
        initialTranslatedBody={existingWriting?.translated_body_text ?? ""}
      />
    </main>
  );
}

import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug, getLensTypes } from "@/lib/actions/topics";
import { getUserStatements } from "@/lib/actions/statements";
import { getWritingById } from "@/lib/actions/writings";
import { sectionsFromJson } from "@/lib/writings/detail-paper-sections";
import { DetailPaperForm } from "@/components/editor/detail-paper-form";
import type { Metadata } from "next";
import type { Language } from "@/lib/types/roles";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ statement?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTopicBySlug(slug);

  if (!result.data) {
    return { title: "Topic not found — Anekanta" };
  }

  return {
    title: `Detail Paper — ${result.data.topic.title} — Anekanta`,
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

  const statementId = query.statement?.trim() ?? "";
  if (!statementId) {
    redirect(`/topics/${slug}/contribute`);
  }

  const stmtResult = await getUserStatements(topic.id);
  const existingStatements = stmtResult.data ?? [];
  const matchedStatement = existingStatements.find((s) => s.id === statementId) ?? null;

  if (!matchedStatement) {
    return (
      <main className="max-w-[680px] mx-auto px-6 md:px-12 py-16">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
          {topic.title}
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
          Short contribution required
        </h1>
        <p className="text-warm-grey text-base leading-relaxed mb-8">
          Submit a short statement on the contribute page before writing a Detail Paper,
          or select one of your existing contributions from the side panel.
        </p>
        <Link
          href={`/topics/${slug}/contribute`}
          className="inline-flex h-10 items-center bg-teal px-6 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-charcoal"
        >
          Go to Contribute
        </Link>
      </main>
    );
  }

  const lensResult = await getLensTypes();
  const lenses = lensResult.data ?? [];
  const matchedLens = lenses.find((l) => l.id === matchedStatement.lens_type_id) ?? null;

  let existingWriting = null;
  const { data: linkWriting } = await supabase
    .from("statement_writing_links")
    .select("writing_id")
    .eq("statement_id", matchedStatement.id)
    .maybeSingle();

  if (linkWriting?.writing_id) {
    const w = await getWritingById(linkWriting.writing_id as string);
    existingWriting = w.data;
  }

  const initialLanguage = (existingWriting?.language ??
    matchedStatement.source_language ??
    "en") as Language;

  const initialSections = existingWriting?.sections_json
    ? sectionsFromJson(existingWriting.sections_json)
    : sectionsFromJson(null);

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <DetailPaperForm
        topicId={topic.id}
        topicSlug={slug}
        topicTitle={topic.title}
        topicQuestion={topic.central_question}
        lens={matchedLens}
        initialShortNote={matchedStatement.short_text}
        initialLanguage={initialLanguage}
        initialWritingId={existingWriting?.id ?? null}
        initialStatementId={matchedStatement.id}
        initialTitle={existingWriting?.title ?? ""}
        initialSections={initialSections}
        initialTranslatedBody={existingWriting?.translated_body_text ?? ""}
        initialFileUrl={(existingWriting as { file_url?: string | null })?.file_url ?? null}
        initialContentFormat={existingWriting?.content_format ?? null}
      />
    </main>
  );
}

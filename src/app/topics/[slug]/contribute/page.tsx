import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug, getLensTypes } from "@/lib/actions/topics";
import { getUserStatements } from "@/lib/actions/statements";
import { ContributeForm } from "./contribute-form";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTopicBySlug(slug);

  if (!result.data) {
    return { title: "Topic not found — Anekanta" };
  }

  return {
    title: `Contribute — ${result.data.topic.title} — Anekanta`,
    description: `Add your perspective to: ${result.data.topic.central_question}`,
  };
}

export default async function ContributePage({ params }: PageProps) {
  const { slug } = await params;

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

  const lensResult = await getLensTypes();
  const lenses = lensResult.data ?? [];

  const stmtResult = await getUserStatements(topic.id);
  const existingStatements = stmtResult.data ?? [];

  const statementIds = existingStatements.map((s) => s.id);
  let statementWritingLinks: { statement_id: string; writing_id: string }[] = [];

  if (statementIds.length > 0) {
    const { data: links } = await supabase
      .from("statement_writing_links")
      .select("statement_id, writing_id")
      .in("statement_id", statementIds);

    statementWritingLinks = (links ?? []) as { statement_id: string; writing_id: string }[];
  }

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
          This topic is no longer accepting new statements
          {topic.status === "active" ? " (expiry has passed)" : ` (status: ${topic.status})`}.
          You can still read the contributions on the topic page when it is public.
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <nav className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium uppercase tracking-[0.15em]">
        <Link href="/" className="text-teal hover:text-charcoal transition-colors duration-200">
          Home
        </Link>
        <span className="text-warm-grey/50" aria-hidden="true">
          /
        </span>
        <Link
          href={`/topics/${slug}`}
          className="text-warm-grey hover:text-charcoal transition-colors duration-200"
        >
          {topic.title}
        </Link>
      </nav>

      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Contribute
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-3 max-w-[65ch]">
        {topic.title}
      </h1>

      <p className="text-warm-grey text-base mb-4 max-w-[65ch]">
        {topic.central_question}
      </p>

      {topic.description && (
        <div className="mb-6 max-w-[65ch]">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-2">
            Topic description
          </span>
          <p className="text-charcoal text-base leading-relaxed whitespace-pre-wrap">
            {topic.description}
          </p>
        </div>
      )}

      {topic.framing_note && (
        <div className="mb-12 max-w-[65ch] border-l-2 border-teal/40 pl-4">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal block mb-2">
            Topic synthesis
          </span>
          <p className="text-charcoal text-base leading-relaxed whitespace-pre-wrap">
            {topic.framing_note}
          </p>
          <p className="mt-2 text-xs text-warm-grey">
            Use this brief to choose which lens of the Anekanta framework fits
            your perspective.
          </p>
        </div>
      )}

      {!topic.framing_note && <div className="mb-12" />}

      <ContributeForm
        topicId={topic.id}
        topicSlug={slug}
        topicTitle={topic.title}
        lenses={lenses}
        existingStatements={existingStatements}
        statementWritingLinks={statementWritingLinks}
      />
    </main>
  );
}

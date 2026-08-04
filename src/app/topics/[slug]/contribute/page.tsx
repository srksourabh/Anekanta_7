import { notFound, redirect } from "next/navigation";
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

  // Auth check
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  // Fetch topic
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

  // Fetch lens types
  const lensResult = await getLensTypes();
  const lenses = lensResult.data ?? [];

  // Check if user already has a statement for this topic
  const stmtResult = await getUserStatements(topic.id);
  const existingStatements = stmtResult.data ?? [];

  // If the topic is not accepting contributions, show a message instead of the form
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
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Contribute
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-3 max-w-[65ch]">
        {topic.title}
      </h1>

      <p className="text-warm-grey text-base mb-12 max-w-[65ch]">
        {topic.central_question}
      </p>

      <ContributeForm
        topicId={topic.id}
        topicSlug={slug}
        lenses={lenses}
        existingStatements={existingStatements}
      />
    </main>
  );
}

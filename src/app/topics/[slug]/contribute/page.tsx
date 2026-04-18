import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug, getLensTypes } from "@/lib/actions/topics";
import { getUserStatement } from "@/lib/actions/statements";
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
    notFound();
  }

  const { topic } = topicResult.data;

  // Fetch lens types
  const lensResult = await getLensTypes();
  const lenses = lensResult.data ?? [];

  // Check if user already has a statement for this topic
  const stmtResult = await getUserStatement(topic.id);
  const existingStatement = stmtResult.data ?? null;

  // If the topic is not active, show a message instead of the form
  if (topic.status !== "active") {
    return (
      <main className="max-w-[680px] mx-auto px-6 md:px-12 py-16">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
          {topic.title}
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
          Contributions are closed
        </h1>
        <p className="text-warm-grey text-base leading-relaxed">
          This topic is currently <strong>{topic.status}</strong> and no longer
          accepting new statements. You can still read the contributions on the
          topic page.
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
        existingStatement={existingStatement}
      />
    </main>
  );
}

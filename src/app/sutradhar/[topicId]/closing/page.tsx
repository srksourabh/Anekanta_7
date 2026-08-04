import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar } from "@/lib/types/roles";
import { isTopicInClosing } from "@/lib/topics/lifecycle";
import { getTopicDocument } from "@/lib/actions/closing";
import { getTopicSynthesis } from "@/lib/actions/synthesis";
import { ClosingWorkspace } from "@/components/sutradhar/closing-workspace";
import type { GlobalRole } from "@/lib/types/roles";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ topicId: string }>;
}

export const metadata: Metadata = {
  title: "Closing workspace — Anekanta",
};

export default async function ClosingPage({ params }: PageProps) {
  const { topicId } = await params;
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  if (!profile || !isSutradhar(profile.global_role as GlobalRole)) {
    redirect("/");
  }

  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, title, slug, central_question, status, end_date, sutradhar_id")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    notFound();
  }

  const isAdmin = profile.global_role === "admin";
  if (!isAdmin && topic.sutradhar_id !== userData.user.id) {
    redirect("/sutradhar/dashboard");
  }

  const inClosing =
    topic.status === "archived" || isTopicInClosing(topic);

  if (!inClosing) {
    return (
      <main className="max-w-[860px] mx-auto px-6 md:px-12 py-16">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
          Sutradhar / Closing
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
          {topic.title}
        </h1>
        <p className="text-warm-grey text-base max-w-[65ch]">
          This workspace opens after the topic expiry date. Set or wait for expiry
          from your dashboard, then return here to write your narrative and generate
          the comprehensive document.
        </p>
      </main>
    );
  }

  const [docResult, synthResult] = await Promise.all([
    getTopicDocument(topicId),
    getTopicSynthesis(topicId),
  ]);

  const doc = docResult.data;
  const synthesis = synthResult.data;

  return (
    <main className="max-w-[860px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Sutradhar / Closing
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-2">
        {topic.title}
      </h1>
      <p className="text-warm-grey text-base mb-12 max-w-[65ch]">
        {topic.central_question}
      </p>

      <ClosingWorkspace
        topicId={topicId}
        topicSlug={topic.slug}
        initialNarrative={doc?.closing_narrative ?? ""}
        initialDocumentHtml={doc?.ai_document ?? null}
        citations={doc?.citations ?? []}
        isAiGenerated={doc?.is_ai_generated ?? false}
        isPublished={doc?.is_published ?? topic.status === "archived"}
        hasSynthesis={Boolean(synthesis)}
        synthesisPublished={synthesis?.is_published ?? false}
      />
    </main>
  );
}

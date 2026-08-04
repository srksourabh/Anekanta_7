import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar } from "@/lib/types/roles";
import { getTopicSynthesis } from "@/lib/actions/synthesis";
import { SynthesisEditor } from "./synthesis-editor";
import type { GlobalRole, TopicStatus } from "@/lib/types/roles";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ topicId: string }>;
}

export const metadata: Metadata = {
  title: "Write Synthesis — Anekanta",
};

// Synthesis can be published once the topic is in closing or archived
const PUBLISHABLE_STATUSES: TopicStatus[] = ["mature", "archived"];

function isPublishable(status: TopicStatus, endDate: string | null): boolean {
  if (PUBLISHABLE_STATUSES.includes(status)) return true;
  if (status === "active" && endDate && new Date(endDate).getTime() <= Date.now()) {
    return true;
  }
  return false;
}

export default async function SynthesisPage({ params }: PageProps) {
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
    .select("id, title, central_question, status, sutradhar_id, end_date")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    notFound();
  }

  const isAdmin = profile.global_role === "admin";
  if (!isAdmin && topic.sutradhar_id !== userData.user.id) {
    redirect("/sutradhar/dashboard");
  }

  const synthesisResult = await getTopicSynthesis(topicId);
  const synthesis = synthesisResult.data;

  const canPublish = isPublishable(topic.status as TopicStatus, topic.end_date);

  return (
    <main className="max-w-[860px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Sutradhar / Synthesis
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-2">
        {topic.title}
      </h1>

      <div className="flex items-center gap-4 mb-12">
        <p className="text-warm-grey text-base max-w-[65ch]">
          {topic.central_question}
        </p>
        <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey bg-taupe px-2 py-0.5 shrink-0">
          {topic.status}
        </span>
      </div>

      <SynthesisEditor
        topicId={topicId}
        initialContent={synthesis?.content ?? ""}
        canPublish={canPublish}
        isPublished={synthesis?.is_published ?? false}
      />
    </main>
  );
}

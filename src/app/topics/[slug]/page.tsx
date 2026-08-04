import { notFound } from "next/navigation";
import { getTopicBySlug } from "@/lib/actions/topics";
import { getPublishedTopicDocumentBySlug } from "@/lib/actions/closing";
import { getTopicSynthesis } from "@/lib/actions/synthesis";
import { TopicDetail } from "@/components/topic/topic-detail";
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

  const { topic } = result.data;

  return {
    title: `${topic.title} — Anekanta`,
    description: topic.central_question,
  };
}

export default async function TopicDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await getTopicBySlug(slug);

  if (!result.data) {
    if (result.error?.includes("private closing")) {
      return (
        <main className="max-w-[680px] mx-auto px-6 md:px-12 py-16">
          <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
            Topic in private closing
          </h1>
          <p className="text-warm-grey text-base leading-relaxed">
            This topic has passed its expiry date and is currently visible only to its
            Sutradhar while they prepare the synthesis and comprehensive document. It will
            return to the public archive when published.
          </p>
        </main>
      );
    }
    notFound();
  }

  const { topic, sutradhar, lenses, totalContributors } = result.data;

  const [docResult, synthResult] =
    topic.status === "archived"
      ? await Promise.all([
          getPublishedTopicDocumentBySlug(slug),
          getTopicSynthesis(topic.id),
        ])
      : [{ data: null }, { data: null }];

  const publishedDoc = docResult.data?.document ?? null;
  const publishedSynthesis =
    synthResult.data?.is_published ? synthResult.data : null;

  return (
    <TopicDetail
      topic={topic}
      sutradhar={sutradhar}
      lenses={lenses}
      totalContributors={totalContributors}
      comprehensiveDocumentHtml={publishedDoc?.ai_document ?? null}
      synthesisContent={publishedSynthesis?.content ?? null}
    />
  );
}

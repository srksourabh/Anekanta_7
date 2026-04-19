import { notFound } from "next/navigation";
import { getTopicBySlug } from "@/lib/actions/topics";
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
    notFound();
  }

  const { topic, sutradhar, lenses, totalContributors } = result.data;

  return (
    <TopicDetail
      topic={topic}
      sutradhar={sutradhar}
      lenses={lenses}
      totalContributors={totalContributors}
    />
  );
}

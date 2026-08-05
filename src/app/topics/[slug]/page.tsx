import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTopicBySlug, getLensTypes } from "@/lib/actions/topics";
import { getPublishedTopicDocumentBySlug } from "@/lib/actions/closing";
import { getTopicSynthesis } from "@/lib/actions/synthesis";
import { getUserStatements } from "@/lib/actions/statements";
import { TopicDetail } from "@/components/topic/topic-detail";
import { JsonLd, topicWebPageSchema } from "@/components/seo/json-ld";
import { getSiteUrl, noIndexRobots } from "@/lib/seo";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ statement?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTopicBySlug(slug);

  if (!result.data) {
    return {
      title: "Topic not found",
      robots: noIndexRobots,
    };
  }

  const { topic } = result.data;
  const description =
    topic.central_question?.trim() ||
    topic.description?.trim() ||
    `Structured dialogue on ${topic.title} across seven viewpoints on Anekanta.`;
  const path = `/topics/${topic.slug}`;

  return {
    title: topic.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title: topic.title,
      description,
      url: path,
      siteName: "Anekanta",
      locale: "en_IN",
      publishedTime: topic.created_at,
      modifiedTime: topic.updated_at,
    },
    twitter: {
      card: "summary_large_image",
      title: topic.title,
      description,
    },
  };
}

export default async function TopicDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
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

  let selectedContribution = null;
  const statementId = query.statement?.trim() ?? "";

  if (statementId) {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();

    if (userData.user) {
      const userStmts = await getUserStatements(topic.id);
      const matched = userStmts.data?.find((s) => s.id === statementId) ?? null;

      if (matched) {
        const lensResult = await getLensTypes();
        const lensTypes = lensResult.data ?? [];
        const lens = lensTypes.find((l) => l.id === matched.lens_type_id) ?? null;

        if (lens) {
          selectedContribution = {
            id: matched.id,
            short_text: matched.short_text,
            lens,
          };
        }
      }
    }
  }

  return (
    <>
      <JsonLd
        data={topicWebPageSchema({
          siteUrl: getSiteUrl(),
          slug: topic.slug,
          title: topic.title,
          description:
            topic.central_question?.trim() ||
            topic.description?.trim() ||
            topic.title,
          datePublished: topic.created_at,
          dateModified: topic.updated_at,
        })}
      />
      <TopicDetail
        topic={topic}
        sutradhar={sutradhar}
        lenses={lenses}
        totalContributors={totalContributors}
        comprehensiveDocumentHtml={publishedDoc?.ai_document ?? null}
        synthesisContent={publishedSynthesis?.content ?? null}
        selectedContribution={selectedContribution}
      />
    </>
  );
}

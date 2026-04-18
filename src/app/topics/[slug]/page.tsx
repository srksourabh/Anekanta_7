import { notFound } from "next/navigation";
import { getTopicBySlug } from "@/lib/actions/topics";
import { TopicHeader } from "@/components/topic/topic-header";
import { LensSection } from "@/components/topic/lens-section";
import { SutradharBlock } from "@/components/topic/sutradhar-block";
import { Heptagon } from "@/components/heptagon/heptagon";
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

  const isArchived = topic.status === "archived" || topic.status === "mature";

  // Build lens data for the heptagon
  const heptagonLensData = lenses.map((l) => ({
    lensId: l.lens.id,
    name: l.lens.name_en,
    contributorCount: l.contributorCount,
    hasFeatured: l.statements.some((s) => s.is_featured),
  }));

  // Collect unique contributors for the contributors list
  const contributorsMap = new Map<string, { name: string; profession: string | null }>();
  for (const lensGroup of lenses) {
    for (const stmt of lensGroup.statements) {
      if (!contributorsMap.has(stmt.author.id)) {
        contributorsMap.set(stmt.author.id, {
          name: stmt.author.name,
          profession: stmt.author.profession,
        });
      }
    }
  }
  const contributors = Array.from(contributorsMap.values());

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      {/* A. Topic header */}
      <TopicHeader
        title={topic.title}
        centralQuestion={topic.central_question}
        sutradharName={sutradhar?.name ?? null}
        startDate={topic.start_date}
        endDate={topic.end_date}
        status={topic.status}
      />

      {/* B. Heptagon */}
      <div className="flex justify-center mb-16">
        <Heptagon
          lensData={heptagonLensData}
          isArchived={isArchived}
          size={400}
        />
      </div>

      {/* C. Lens sections */}
      <div className="mb-16">
        {lenses.map((lensGroup) => (
          <LensSection
            key={lensGroup.lens.id}
            lens={lensGroup.lens}
            statements={lensGroup.statements}
            isArchived={isArchived}
          />
        ))}
      </div>

      {/* D. Sutradhar's note */}
      {topic.framing_note && sutradhar && (
        <SutradharBlock
          sutradharName={sutradhar.name}
          content={topic.framing_note}
          label="Sutradhar's Note"
        />
      )}

      {/* E. Contributors */}
      {contributors.length > 0 && (
        <section className="border-t border-charcoal/15 pt-10">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
            Contributors ({totalContributors})
          </span>
          <ul className="flex flex-wrap gap-x-8 gap-y-2">
            {contributors.map((c) => (
              <li key={c.name} className="text-sm text-charcoal">
                {c.name}
                {c.profession && (
                  <span className="text-warm-grey ml-1">· {c.profession}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

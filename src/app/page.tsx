import { getActiveTopics, getArchivedTopics } from "@/lib/actions/topics";
import { TopicCard } from "@/components/topic/topic-card";
import { HeroSection } from "@/components/home/hero-section";
import { HeroSketch } from "@/components/home/hero-sketch";
import { SectionLabel } from "@/components/home/section-label";

export default async function HomePage() {
  let activeTopics: Awaited<ReturnType<typeof getActiveTopics>>["data"] = [];
  let archivedTopics: Awaited<ReturnType<typeof getArchivedTopics>>["data"] = [];

  try {
    const [activeResult, archivedResult] = await Promise.all([
      getActiveTopics(),
      getArchivedTopics(),
    ]);
    activeTopics = activeResult.data || [];
    archivedTopics = archivedResult.data || [];
  } catch {
    // Supabase unavailable — show page without topics
  }

  return (
    <div className="mx-auto max-w-[1280px] px-6 md:px-8 lg:px-16">
      {/* Hero — two-column on desktop, stacked on mobile */}
      <section className="py-16 lg:py-24">
        <div className="flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-16">
          <HeroSection />
          <div className="flex-shrink-0 flex justify-center lg:justify-end">
            <HeroSketch />
          </div>
        </div>
      </section>

      {/* Active Topics */}
      {activeTopics.length > 0 && (
        <section className="border-t border-charcoal/10 py-24">
          <SectionLabel i18nKey="home.activeTopics" />
          <div className="mt-8 grid gap-0 md:grid-cols-2">
            {activeTopics.map((topic) => (
              <TopicCard
                key={topic.id}
                title={topic.title}
                slug={topic.slug}
                sutradharName={null}
                status={topic.status}
                endDate={topic.end_date}
                contributorCount={topic.contributorCount}
                lensData={[]}
              />
            ))}
          </div>
        </section>
      )}

      {/* Archive */}
      {archivedTopics.length > 0 && (
        <section className="border-t border-charcoal/10 py-24">
          <SectionLabel i18nKey="home.archive" />
          <div className="mt-8 grid gap-0 md:grid-cols-2">
            {archivedTopics.map((topic) => (
              <TopicCard
                key={topic.id}
                title={topic.title}
                slug={topic.slug}
                sutradharName={null}
                status={topic.status}
                endDate={topic.end_date}
                contributorCount={0}
                lensData={[]}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

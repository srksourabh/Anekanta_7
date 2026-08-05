import { getActiveTopics, getArchivedTopics } from "@/lib/actions/topics";
import { TopicCard } from "@/components/topic/topic-card";
import { SectionLabel, EmptyMessage } from "@/components/home/section-label";

export const metadata = {
  title: "Topics",
  description:
    "Explore active and archived structured dialogue topics on Anekanta — multiperspective conversations across seven lenses.",
  alternates: { canonical: "/topics" },
  openGraph: {
    title: "Topics",
    description:
      "Explore active and archived structured dialogue topics on Anekanta.",
    url: "/topics",
  },
};

export default async function TopicsPage() {
  const [activeResult, archivedResult] = await Promise.all([
    getActiveTopics(),
    getArchivedTopics(),
  ]);

  const activeTopics = activeResult.data ?? [];
  const archivedTopics = archivedResult.data ?? [];

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <section className="mb-20">
        <div className="mb-8">
          <SectionLabel i18nKey="home.activeTopics" />
        </div>

        {activeTopics.length === 0 ? (
          <EmptyMessage i18nKey="topic.noActiveTopics" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
            {activeTopics.map((topic) => (
              <TopicCard
                key={topic.id}
                title={topic.title}
                slug={topic.slug}
                sutradharName={null}
                status={topic.status}
                endDate={topic.end_date}
                contributorCount={topic.contributorCount}
              />
            ))}
          </div>
        )}
      </section>

      <hr className="border-t border-charcoal/15 mb-20" />

      <section>
        <div className="mb-8">
          <SectionLabel i18nKey="home.archive" />
        </div>

        {archivedTopics.length === 0 ? (
          <EmptyMessage i18nKey="topic.noArchivedTopics" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
            {archivedTopics.map((topic) => (
              <TopicCard
                key={topic.id}
                title={topic.title}
                slug={topic.slug}
                sutradharName={null}
                status={topic.status}
                endDate={topic.end_date}
                contributorCount={0}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

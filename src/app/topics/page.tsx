import { getActiveTopics, getArchivedTopics } from "@/lib/actions/topics";
import { TopicCard } from "@/components/topic/topic-card";

// All lens IDs for the mini heptagon when we don't have per-lens data
const EMPTY_LENS_DATA = Array.from({ length: 7 }, (_, i) => ({
  lensId: i + 1,
  contributorCount: 0,
}));

export const metadata = {
  title: "Topics — Anekanta",
  description: "Explore active and archived dialogue topics on Anekanta.",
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
      {/* Active Topics */}
      <section className="mb-20">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-8">
          Active Topics
        </span>

        {activeTopics.length === 0 ? (
          <p className="text-warm-grey text-sm">No active topics at this time.</p>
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
                lensData={EMPTY_LENS_DATA}
              />
            ))}
          </div>
        )}
      </section>

      {/* Divider */}
      <hr className="border-t border-charcoal/15 mb-20" />

      {/* Archive */}
      <section>
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-8">
          Archive
        </span>

        {archivedTopics.length === 0 ? (
          <p className="text-warm-grey text-sm">No archived topics yet.</p>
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
                lensData={EMPTY_LENS_DATA}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

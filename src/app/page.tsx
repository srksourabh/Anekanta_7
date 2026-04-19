import Link from "next/link";
import Image from "next/image";
import { getActiveTopics, getArchivedTopics } from "@/lib/actions/topics";
import { TopicCard } from "@/components/topic/topic-card";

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
      {/* Hero */}
      <section className="py-24 lg:py-32">
        <div className="mb-8">
          <Image
            src="/logo.png"
            alt=""
            width={80}
            height={80}
            className="object-contain opacity-90"
            priority
          />
        </div>
        <h1 className="max-w-4xl font-serif text-4xl font-bold leading-tight tracking-tight md:text-6xl">
          Every meaningful issue has multiple valid perspectives
        </h1>
        <p className="mt-6 max-w-prose text-lg leading-relaxed text-warm-grey">
          Anekanta is a structured dialogue platform where topics are explored
          through seven lenses — not flattened into two sides. Contributors
          place their thinking within a chosen viewpoint so readers can perceive
          the full terrain of an issue.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/topics"
            className="inline-flex h-12 items-center bg-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-500 hover:bg-teal"
          >
            Explore Topics
          </Link>
          <Link
            href="/topics/propose"
            className="inline-flex h-12 items-center border border-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-500 hover:bg-charcoal hover:text-alabaster"
          >
            Propose a Topic
          </Link>
          <Link
            href="/profile/apply-sutradhar"
            className="inline-flex h-12 items-center text-xs font-medium uppercase tracking-[0.2em] text-teal transition-colors duration-300 hover:text-charcoal"
          >
            Apply as Sutradhar
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-charcoal/10 py-24">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          How It Works
        </p>
        <div className="mt-8 grid gap-12 md:grid-cols-5">
          {[
            { step: "One topic", desc: "A meaningful question framed for exploration" },
            { step: "Seven lenses", desc: "From agreement to complexity, every angle has a place" },
            { step: "Many contributors", desc: "Each chooses one lens and speaks from within it" },
            { step: "One Sutradhar", desc: "A curator who guides, curates, and synthesizes" },
            { step: "Archive forever", desc: "After six months, it becomes a knowledge object" },
          ].map((item) => (
            <div key={item.step}>
              <p className="font-serif text-lg font-semibold">{item.step}</p>
              <p className="mt-2 text-sm leading-relaxed text-warm-grey">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Active Topics */}
      {activeTopics.length > 0 && (
        <section className="border-t border-charcoal/10 py-24">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
            Active Topics
          </p>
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
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
            Archive
          </p>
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

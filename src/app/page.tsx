import Link from "next/link";
import Image from "next/image";
import { getActiveTopics, getArchivedTopics } from "@/lib/actions/topics";
import { TopicCard } from "@/components/topic/topic-card";
import { HeroSketch } from "@/components/home/hero-sketch";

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
          {/* Left: text content */}
          <div className="flex-1 min-w-0">
            <div className="mb-6">
              <Image
                src="/logo.png"
                alt=""
                width={64}
                height={64}
                className="object-contain opacity-90"
                priority
              />
            </div>
            <h1 className="max-w-2xl font-serif text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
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
          </div>

          {/* Right: generative geometry (click to regenerate) */}
          <div className="flex-shrink-0 flex justify-center lg:justify-end">
            <HeroSketch />
          </div>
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

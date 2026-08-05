import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import { isAdmin, isSutradhar } from "@/lib/types/roles";
import type { GlobalRole, TopicStatus } from "@/lib/types/roles";
import { InviteFriends } from "@/components/dashboard/invite-friends";

import { noIndexRobots } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: noIndexRobots,
};

interface StatementRow {
  id: string;
  short_text: string;
  status: string;
  created_at: string;
  lens_type_id: number;
  topics: { slug: string; title: string; status: TopicStatus } | null;
  lens_types: { name_en: string } | null;
}

interface WritingRow {
  id: string;
  title: string;
  allow_publish: boolean;
  published_status: string | null;
  created_at: string;
  topics: { slug: string; title: string; status: TopicStatus } | null;
}

interface TimelineItem {
  id: string;
  kind: "statement" | "writing";
  at: string;
  title: string;
  excerpt: string;
  topicTitle: string;
  topicSlug: string;
  href: string;
  meta?: string;
}

interface RepoTopic {
  slug: string;
  title: string;
  status: TopicStatus;
}

function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function appBaseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "https://anekanta-7.vercel.app").replace(
    /\/$/,
    ""
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function roleNote(role: GlobalRole): string | null {
  if (isAdmin(role)) {
    return "You are also a Sutradhar and Admin — use Sutradhar Zone and Admin Zone in the nav.";
  }
  if (isSutradhar(role)) {
    return "You are also a Sutradhar — use Sutradhar Zone in the nav for curation work.";
  }
  if (role === "pending_sutradhar") {
    return "Your Sutradhar application is pending review.";
  }
  return null;
}

export default async function DrashtaDashboardPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    redirect("/login");
  }

  const userId = userData.user.id;

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, global_role")
    .eq("id", userId)
    .single();

  if (!profile) {
    redirect("/login");
  }

  const role = profile.global_role as GlobalRole;
  const userName = (profile.name as string) || "Drashta";
  const note = roleNote(role);

  const [{ data: statementRows }, { data: writingRows }] = await Promise.all([
    supabase
      .from("statements")
      .select(
        "id, short_text, status, created_at, lens_type_id, topics(slug, title, status), lens_types(name_en)"
      )
      .eq("author_id", userId)
      .neq("status", "deleted")
      .order("created_at", { ascending: false }),
    supabase
      .from("drashta_writings")
      .select(
        "id, title, allow_publish, published_status, created_at, topics(slug, title, status)"
      )
      .eq("author_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const statements: StatementRow[] = (statementRows ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: r.id as string,
      short_text: r.short_text as string,
      status: r.status as string,
      created_at: r.created_at as string,
      lens_type_id: r.lens_type_id as number,
      topics: unwrapOne(
        r.topics as StatementRow["topics"] | StatementRow["topics"][] | null
      ),
      lens_types: unwrapOne(
        r.lens_types as
          | StatementRow["lens_types"]
          | StatementRow["lens_types"][]
          | null
      ),
    };
  });

  const writings: WritingRow[] = (writingRows ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: r.id as string,
      title: r.title as string,
      allow_publish: r.allow_publish as boolean,
      published_status: r.published_status as string | null,
      created_at: r.created_at as string,
      topics: unwrapOne(
        r.topics as WritingRow["topics"] | WritingRow["topics"][] | null
      ),
    };
  });

  const repoMap = new Map<string, RepoTopic>();
  for (const s of statements) {
    if (s.topics?.slug) {
      repoMap.set(s.topics.slug, {
        slug: s.topics.slug,
        title: s.topics.title,
        status: s.topics.status,
      });
    }
  }
  for (const w of writings) {
    if (w.topics?.slug) {
      repoMap.set(w.topics.slug, {
        slug: w.topics.slug,
        title: w.topics.title,
        status: w.topics.status,
      });
    }
  }
  const repositories = Array.from(repoMap.values()).sort((a, b) =>
    a.title.localeCompare(b.title)
  );

  const timeline: TimelineItem[] = [
    ...statements.map((s) => ({
      id: `s-${s.id}`,
      kind: "statement" as const,
      at: s.created_at,
      title: s.lens_types?.name_en ?? "Contribution",
      excerpt: s.short_text,
      topicTitle: s.topics?.title ?? "Topic",
      topicSlug: s.topics?.slug ?? "",
      href: s.topics?.slug
        ? `/topics/${s.topics.slug}?statement=${s.id}`
        : "/topics",
      meta: s.status !== "visible" ? s.status : undefined,
    })),
    ...writings.map((w) => ({
      id: `w-${w.id}`,
      kind: "writing" as const,
      at: w.created_at,
      title: w.title,
      excerpt: w.allow_publish ? "Published Detail Paper" : "Draft Detail Paper",
      topicTitle: w.topics?.title ?? "Topic",
      topicSlug: w.topics?.slug ?? "",
      href:
        w.topics?.slug && w.allow_publish
          ? `/topics/${w.topics.slug}/repository/${userId}/${w.id}`
          : w.topics?.slug
            ? `/topics/${w.topics.slug}/write`
            : "/topics",
      meta: w.allow_publish ? "published" : "draft",
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Drashta
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-2">
        {userName}&apos;s Dashboard
      </h1>
      <p className="text-warm-grey text-base mb-4 max-w-[65ch]">
        Your contributions, Detail Papers, repositories, and chronological
        journey across topics.
      </p>
      {note && <p className="text-sm text-teal mb-12 max-w-[65ch]">{note}</p>}
      {!note && <div className="mb-12" />}

      <InviteFriends appUrl={appBaseUrl()} userId={userId} userName={userName} />

      {/* Contributions */}
      <section className="mb-16">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4 border-b border-charcoal/10 pb-3">
          Contributions
        </h2>
        {statements.length === 0 ? (
          <EmptyHint>
            No statements yet.{" "}
            <Link href="/topics" className="text-teal hover:underline">
              Explore topics
            </Link>{" "}
            to contribute.
          </EmptyHint>
        ) : (
          <div className="flex flex-col gap-3">
            {statements.map((s) => (
              <div key={s.id} className="border border-charcoal/10 p-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-2 text-xs text-warm-grey">
                  <span className="uppercase tracking-[0.15em] text-teal">
                    {s.lens_types?.name_en ?? "Lens"}
                  </span>
                  {s.topics && (
                    <Link
                      href={`/topics/${s.topics.slug}`}
                      className="hover:text-charcoal transition-colors"
                    >
                      {s.topics.title}
                    </Link>
                  )}
                  <span>{formatDate(s.created_at)}</span>
                  {s.status !== "visible" && (
                    <span className="uppercase tracking-[0.1em]">{s.status}</span>
                  )}
                </div>
                <p className="content-font text-charcoal text-sm max-w-[65ch]">{s.short_text}</p>
                {s.topics && (
                  <Link
                    href={`/topics/${s.topics.slug}?statement=${s.id}`}
                    className="inline-block mt-3 text-xs font-medium uppercase tracking-[0.15em] text-teal hover:text-charcoal transition-colors"
                  >
                    View on topic
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Detail Papers */}
      <section className="mb-16">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4 border-b border-charcoal/10 pb-3">
          Detail Papers &amp; write-ups
        </h2>
        {writings.length === 0 ? (
          <EmptyHint>
            No Detail Papers yet. Open an active topic and use Write to add a
            long-form piece.
          </EmptyHint>
        ) : (
          <div className="flex flex-col gap-3">
            {writings.map((w) => (
              <div key={w.id} className="border border-charcoal/10 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                  <h3 className="font-serif text-lg text-charcoal">{w.title}</h3>
                  <span className="text-xs uppercase tracking-[0.15em] text-warm-grey">
                    {w.allow_publish ? "Published" : "Draft"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-warm-grey mb-3">
                  {w.topics && (
                    <Link
                      href={`/topics/${w.topics.slug}`}
                      className="hover:text-charcoal transition-colors"
                    >
                      {w.topics.title}
                    </Link>
                  )}
                  <span>{formatDate(w.created_at)}</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {w.topics && w.allow_publish && (
                    <Link
                      href={`/topics/${w.topics.slug}/repository/${userId}/${w.id}`}
                      className="text-xs font-medium uppercase tracking-[0.15em] text-teal border border-teal px-3 py-1.5 transition-colors hover:bg-teal hover:text-alabaster"
                    >
                      View paper
                    </Link>
                  )}
                  {w.topics && (
                    <Link
                      href={`/topics/${w.topics.slug}/write`}
                      className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey border border-charcoal/20 px-3 py-1.5 transition-colors hover:border-charcoal hover:text-charcoal"
                    >
                      Write / edit
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Repositories */}
      <section className="mb-16">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4 border-b border-charcoal/10 pb-3">
          Topic repositories
        </h2>
        {repositories.length === 0 ? (
          <EmptyHint>
            Repositories appear here once you contribute to a topic.{" "}
            <Link href="/topics/propose" className="text-teal hover:underline">
              Propose a topic
            </Link>
          </EmptyHint>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {repositories.map((topic) => (
              <div key={topic.slug} className="border border-charcoal/10 p-5">
                <h3 className="font-serif text-lg text-charcoal mb-1">
                  {topic.title}
                </h3>
                <p className="text-xs uppercase tracking-[0.15em] text-warm-grey mb-4">
                  {topic.status}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href={`/topics/${topic.slug}/repository/${userId}`}
                    className="text-xs font-medium uppercase tracking-[0.15em] text-teal border border-teal px-3 py-1.5 transition-colors hover:bg-teal hover:text-alabaster"
                  >
                    Repository
                  </Link>
                  <Link
                    href={`/topics/${topic.slug}/repository/${userId}/journey`}
                    className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey border border-charcoal/20 px-3 py-1.5 transition-colors hover:border-charcoal hover:text-charcoal"
                  >
                    Journey
                  </Link>
                  <Link
                    href={`/topics/${topic.slug}`}
                    className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey border border-charcoal/20 px-3 py-1.5 transition-colors hover:border-charcoal hover:text-charcoal"
                  >
                    Topic
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Chronological journey */}
      <section className="mb-8">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4 border-b border-charcoal/10 pb-3">
          Chronological interaction
        </h2>
        {timeline.length === 0 ? (
          <EmptyHint>
            Your timeline across topics will appear as you contribute.
          </EmptyHint>
        ) : (
          <ol className="relative border-l border-charcoal/15 ml-2 flex flex-col gap-0">
            {timeline.map((item) => (
              <li key={item.id} className="pl-6 pb-8 last:pb-0 relative">
                <span className="absolute left-[-5px] top-1.5 h-2.5 w-2.5 bg-teal" />
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-warm-grey mb-1">
                  <span>{formatDate(item.at)}</span>
                  <span className="uppercase tracking-[0.12em]">
                    {item.kind === "statement" ? "Contribution" : "Detail Paper"}
                  </span>
                  {item.meta && (
                    <span className="uppercase tracking-[0.1em]">{item.meta}</span>
                  )}
                </div>
                <p className="font-serif text-base text-charcoal mb-0.5">
                  {item.title}
                </p>
                <p className="text-sm text-warm-grey mb-2 max-w-[65ch] line-clamp-2">
                  {item.excerpt}
                </p>
                <div className="flex flex-wrap gap-x-4 text-xs">
                  {item.topicSlug && (
                    <Link
                      href={`/topics/${item.topicSlug}`}
                      className="text-warm-grey hover:text-charcoal transition-colors"
                    >
                      {item.topicTitle}
                    </Link>
                  )}
                  <Link
                    href={item.href}
                    className="text-teal hover:text-charcoal transition-colors uppercase tracking-[0.12em]"
                  >
                    Open
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}

function EmptyHint({ children }: { children: ReactNode }) {
  return <p className="text-sm text-warm-grey max-w-[65ch]">{children}</p>;
}

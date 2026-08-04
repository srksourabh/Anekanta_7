import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar } from "@/lib/types/roles";
import type { GlobalRole, TopicStatus } from "@/lib/types/roles";
import type { Topic } from "@/lib/actions/topics";
import type { Metadata } from "next";
import { getDrashtaInviteContext } from "@/lib/actions/admin";
import { DrashtaInviteForm } from "@/components/sutradhar/drashta-invite-form";
import { ExpiryDateForm } from "@/components/sutradhar/expiry-date-form";
import { isTopicInClosing } from "@/lib/topics/lifecycle";

export const metadata: Metadata = {
  title: "Sutradhar Dashboard — Anekanta",
};

// Status display helpers
const STATUS_LABEL: Record<TopicStatus, string> = {
  proposed: "Proposed",
  approved: "Approved",
  active: "Active",
  mature: "Mature",
  archived: "Archived",
};

const STATUS_ORDER: TopicStatus[] = ["active", "approved", "mature", "archived", "proposed"];

function StatusBadge({ status }: { status: TopicStatus }) {
  const colorMap: Record<TopicStatus, string> = {
    active: "bg-teal-light text-teal",
    approved: "bg-taupe text-charcoal",
    mature: "bg-taupe text-warm-grey",
    archived: "bg-taupe text-warm-grey",
    proposed: "bg-taupe text-warm-grey",
  };

  return (
    <span
      className={`text-xs font-medium uppercase tracking-[0.15em] px-2 py-0.5 ${colorMap[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

interface TopicWithCount extends Topic {
  contributorCount: number;
}

export default async function SutradharDashboardPage() {
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role, name")
    .eq("id", userData.user.id)
    .single();

  if (!profile || !isSutradhar(profile.global_role as GlobalRole)) {
    redirect("/");
  }

  // Fetch all topics where this user is the assigned sutradhar
  const { data: topicRows, error } = await supabase
    .from("topics")
    .select(`*, topic_roles(count)`)
    .eq("sutradhar_id", userData.user.id)
    .order("created_at", { ascending: false });

  const topics: TopicWithCount[] = (topicRows ?? []).map((row) => {
    const countRow = Array.isArray(row.topic_roles) ? row.topic_roles[0] : null;
    const contributorCount =
      countRow && typeof countRow === "object" && "count" in countRow
        ? Number(countRow.count)
        : 0;

    // Drop nested count join from the topic payload
    const topicFields = { ...row } as Record<string, unknown>;
    delete topicFields.topic_roles;

    return { ...(topicFields as unknown as Topic), contributorCount };
  });

  if (error) {
    return (
      <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
        <p className="text-warm-grey">Could not load topics. Please try again.</p>
      </main>
    );
  }

  // Group topics by status in the defined order
  const grouped = STATUS_ORDER.reduce<Record<string, TopicWithCount[]>>(
    (acc, status) => {
      acc[status] = topics.filter((t) => t.status === status);
      return acc;
    },
    {}
  );

  const inviteCtx = await getDrashtaInviteContext();

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Sutradhar
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-2">
        Your Topics
      </h1>
      <p className="text-warm-grey text-base mb-12">
        Manage and curate the topics you oversee as Sutradhar.
      </p>

      <section className="mb-16 border border-charcoal/10 p-6">
        <h2 className="font-serif text-xl text-charcoal mb-2">Invite a Drashta</h2>
        <p className="text-sm text-warm-grey mb-4 max-w-[65ch]">
          Cast a contributor onto one of your topics. Review the full email draft before
          sending. If they already have an account, they are added as Drashta on that topic.
          Only admins can invite someone to become a Sutradhar.
        </p>
        {inviteCtx.data ? (
          <DrashtaInviteForm
            senderName={inviteCtx.data.senderName}
            topics={inviteCtx.data.topics}
            appUrl={inviteCtx.data.appUrl}
          />
        ) : (
          <p className="text-sm text-red-700">{inviteCtx.error}</p>
        )}
      </section>

      {topics.length === 0 && (
        <p className="text-warm-grey">
          No topics assigned to you yet.
        </p>
      )}

      {STATUS_ORDER.map((status) => {
        const group = grouped[status];
        if (!group || group.length === 0) return null;

        return (
          <section key={status} className="mb-12">
            <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4 border-b border-charcoal/10 pb-3">
              {STATUS_LABEL[status]}
            </h2>

            <div className="flex flex-col gap-4">
              {group.map((topic) => (
                <TopicCard key={topic.id} topic={topic} />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}

function TopicCard({ topic }: { topic: TopicWithCount }) {
  const startDate = topic.start_date
    ? new Date(topic.start_date).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  const endDate = topic.end_date
    ? new Date(topic.end_date).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  const closingReady = isTopicInClosing(topic) || topic.status === "archived";

  return (
    <div className="border border-charcoal/10 p-6">
      <div className="flex items-start justify-between gap-4 mb-3">
        <h3 className="font-serif text-xl font-normal text-charcoal leading-snug">
          {topic.title}
        </h3>
        <StatusBadge status={topic.status} />
      </div>

      <p className="text-warm-grey text-sm mb-4 max-w-[65ch]">
        {topic.central_question}
      </p>

      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-warm-grey mb-5">
        <span>{topic.contributorCount} contributor{topic.contributorCount !== 1 ? "s" : ""}</span>
        {startDate && <span>Started {startDate}</span>}
        {endDate && <span>Ends {endDate}</span>}
        {isTopicInClosing(topic) && (
          <span className="text-teal">Private closing — public archive after you publish</span>
        )}
      </div>

      {(topic.status === "active" || topic.status === "mature") && (
        <div className="mb-5">
          <ExpiryDateForm topicId={topic.id} initialEndDate={topic.end_date} />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/sutradhar/${topic.id}/curate`}
          className="text-xs font-medium uppercase tracking-[0.15em] text-teal border border-teal px-4 py-2 transition-colors duration-300 hover:bg-teal hover:text-alabaster"
        >
          Curate
        </Link>
        {closingReady && (
          <Link
            href={`/sutradhar/${topic.id}/closing`}
            className="text-xs font-medium uppercase tracking-[0.15em] text-alabaster bg-teal px-4 py-2 transition-colors duration-300 hover:bg-charcoal"
          >
            Closing workspace
          </Link>
        )}
        <Link
          href={`/sutradhar/${topic.id}/synthesis`}
          className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey border border-charcoal/20 px-4 py-2 transition-colors duration-300 hover:border-charcoal hover:text-charcoal"
        >
          Write Synthesis
        </Link>
        <Link
          href={`/sutradhar/${topic.id}/status`}
          className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey border border-charcoal/20 px-4 py-2 transition-colors duration-300 hover:border-charcoal hover:text-charcoal"
        >
          Change Status
        </Link>
      </div>
    </div>
  );
}

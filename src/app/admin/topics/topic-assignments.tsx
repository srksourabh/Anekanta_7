"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { assignTopicSutradhar } from "@/lib/actions/admin";
import type {
  AdminManagedTopic,
  SutradharCandidate,
} from "@/lib/actions/admin";
import { LENS_COUNT } from "@/lib/types/lenses";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t as translate } from "@/lib/i18n";

export default function TopicAssignments({
  topics,
  candidates,
}: {
  topics: AdminManagedTopic[];
  candidates: SutradharCandidate[];
}) {
  const { locale } = usePreferences();
  const [isPending, startTransition] = useTransition();
  const [selections, setSelections] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const t of topics) {
      if (t.sutradhar_id) initial[t.id] = t.sutradhar_id;
    }
    return initial;
  });

  const orphanCount = topics.filter((t) => !t.sutradhar_id).length;

  function handleAssign(topic: AdminManagedTopic) {
    const sutradharId = selections[topic.id];
    if (!sutradharId) {
      alert(translate(locale, "adminErrors.selectSutradhar"));
      return;
    }

    if (
      topic.sutradhar_id &&
      topic.sutradhar_id !== sutradharId &&
      topic.sutradhar_name
    ) {
      const ok = window.confirm(
        translate(locale, "adminErrors.reassignConfirm").replace(
          "{name}",
          topic.sutradhar_name
        )
      );
      if (!ok) return;
    }

    startTransition(async () => {
      const result = await assignTopicSutradhar(topic.id, sutradharId);
      if (result.error) alert(result.error);
      else window.location.reload();
    });
  }

  if (topics.length === 0) {
    return <p className="mt-4 text-sm text-warm-grey">No topics yet.</p>;
  }

  return (
    <div className="mt-4">
      <p className="mb-4 text-sm text-warm-grey">
        {topics.length} topic{topics.length === 1 ? "" : "s"}
        {orphanCount > 0 ? (
          <>
            {" "}
            ·{" "}
            <span className="text-teal">
              {orphanCount} without Sutradhar
            </span>
          </>
        ) : null}
      </p>

      <div className="space-y-0">
        {topics.map((topic) => {
          const orphan = !topic.sutradhar_id;
          const endLabel = topic.end_date
            ? new Date(topic.end_date).toLocaleDateString()
            : null;
          const selection = selections[topic.id] ?? "";
          const unchanged = selection === (topic.sutradhar_id ?? "");

          return (
            <div
              key={topic.id}
              className="border-t border-charcoal/10 py-5"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <Link
                      href={`/topics/${topic.slug}`}
                      className="font-serif text-lg font-semibold text-charcoal hover:text-teal"
                    >
                      {topic.title}
                    </Link>
                    <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-warm-grey">
                      {topic.status}
                    </span>
                    {orphan ? (
                      <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-teal">
                        No Sutradhar
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    <Metric
                      label="Contributors"
                      value={String(topic.contributor_count)}
                    />
                    <Metric
                      label="Statements"
                      value={String(topic.statement_count)}
                    />
                    <Metric
                      label="Lenses"
                      value={`${topic.active_lens_count}/${LENS_COUNT}`}
                    />
                    <Metric
                      label="Featured"
                      value={String(topic.featured_count)}
                    />
                    {endLabel ? (
                      <Metric label="Ends" value={endLabel} />
                    ) : null}
                  </div>

                  <p className="mt-2 text-xs text-warm-grey">
                    Moderator (Sutradhar):{" "}
                    <span className="font-medium text-charcoal">
                      {topic.sutradhar_name || "Unassigned"}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 lg:pt-1">
                  <label className="sr-only" htmlFor={`sutradhar-${topic.id}`}>
                    Change moderator for {topic.title}
                  </label>
                  <select
                    id={`sutradhar-${topic.id}`}
                    value={selection}
                    onChange={(e) =>
                      setSelections((prev) => ({
                        ...prev,
                        [topic.id]: e.target.value,
                      }))
                    }
                    className="h-8 min-w-[12rem] border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                    disabled={isPending}
                  >
                    <option value="">Select Sutradhar…</option>
                    {candidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.global_role})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAssign(topic)}
                    disabled={isPending || !selection || unchanged}
                    className="h-8 cursor-pointer bg-teal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-charcoal disabled:opacity-50"
                  >
                    {orphan ? "Assign moderator" : "Change moderator"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="text-base font-semibold tabular-nums text-charcoal">
        {value}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
        {label}
      </span>
    </span>
  );
}

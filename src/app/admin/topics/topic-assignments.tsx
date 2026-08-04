"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { assignTopicSutradhar } from "@/lib/actions/admin";
import type {
  AdminLensInclination,
  AdminManagedTopic,
  SutradharCandidate,
} from "@/lib/actions/admin";
import { LENS_COUNT } from "@/lib/types/lenses";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t as translate } from "@/lib/i18n";

type StatusFilter = "all" | "active" | "archived";

const ARCHIVED_STATUSES = new Set(["mature", "archived"]);

function matchesFilter(status: string, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  const isArchived = ARCHIVED_STATUSES.has(status);
  return filter === "archived" ? isArchived : !isArchived;
}

export default function TopicAssignments({
  topics,
  candidates,
}: {
  topics: AdminManagedTopic[];
  candidates: SutradharCandidate[];
}) {
  const { locale } = usePreferences();
  const [isPending, startTransition] = useTransition();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selections, setSelections] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const t of topics) {
      if (t.sutradhar_id) initial[t.id] = t.sutradhar_id;
    }
    return initial;
  });

  const filtered = useMemo(
    () => topics.filter((t) => matchesFilter(t.status, statusFilter)),
    [topics, statusFilter]
  );

  const counts = useMemo(() => {
    let active = 0;
    let archived = 0;
    for (const t of topics) {
      if (ARCHIVED_STATUSES.has(t.status)) archived += 1;
      else active += 1;
    }
    return { all: topics.length, active, archived };
  }, [topics]);

  const orphanCount = filtered.filter((t) => !t.sutradhar_id).length;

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
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: "All", count: counts.all },
            { id: "active", label: "Active", count: counts.active },
            { id: "archived", label: "Archived", count: counts.archived },
          ] as const
        ).map((chip) => {
          const selected = statusFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setStatusFilter(chip.id)}
              className={`cursor-pointer px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors duration-300 ${
                selected
                  ? "bg-charcoal text-alabaster"
                  : "bg-transparent text-warm-grey hover:text-charcoal"
              }`}
            >
              {chip.label}
              <span className="ml-1.5 tabular-nums opacity-70">{chip.count}</span>
            </button>
          );
        })}
      </div>

      <p className="mb-4 text-sm text-warm-grey">
        {filtered.length} topic{filtered.length === 1 ? "" : "s"}
        {statusFilter !== "all" ? ` (${statusFilter})` : ""}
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

      {filtered.length === 0 ? (
        <p className="text-sm text-warm-grey">
          No topics match this filter.
        </p>
      ) : (
        <div className="space-y-0">
          {filtered.map((topic) => {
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

                    <p className="mt-2 font-serif text-base text-charcoal">
                      <span className="text-[10px] font-sans font-medium uppercase tracking-[0.2em] text-warm-grey">
                        Sutradhar
                      </span>{" "}
                      <span className="font-semibold">
                        {topic.sutradhar_name || "Unassigned"}
                      </span>
                    </p>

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

                    <LensInclinationRow lenses={topic.lens_inclinations} />
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:pt-1">
                    <label
                      className="sr-only"
                      htmlFor={`sutradhar-${topic.id}`}
                    >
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
      )}
    </div>
  );
}

function LensInclinationRow({
  lenses,
}: {
  lenses: AdminLensInclination[];
}) {
  if (!lenses || lenses.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
        Inclinations
      </span>
      {lenses.map((lens) => {
        const empty = lens.statement_count === 0;
        return (
          <span
            key={lens.lens_id}
            title={`${lens.name}: ${lens.statement_count} statement${
              lens.statement_count === 1 ? "" : "s"
            }, ${lens.contributor_count} contributor${
              lens.contributor_count === 1 ? "" : "s"
            }`}
            className={`inline-flex items-baseline gap-1 border px-1.5 py-0.5 text-[10px] tracking-wide ${
              empty
                ? "border-charcoal/10 text-warm-grey/50"
                : "border-charcoal/20 text-charcoal"
            }`}
          >
            <span className="font-medium">{lens.short_label}</span>
            <span className="tabular-nums font-semibold">
              {lens.statement_count}
            </span>
            {lens.contributor_count > 0 &&
            lens.contributor_count !== lens.statement_count ? (
              <span className="tabular-nums text-warm-grey">
                /{lens.contributor_count}
              </span>
            ) : null}
          </span>
        );
      })}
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

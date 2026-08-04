"use client";

import { useState, useTransition } from "react";
import { assignTopicSutradhar } from "@/lib/actions/admin";
import type {
  AdminManagedTopic,
  SutradharCandidate,
} from "@/lib/actions/admin";

export default function TopicAssignments({
  topics,
  candidates,
}: {
  topics: AdminManagedTopic[];
  candidates: SutradharCandidate[];
}) {
  const [isPending, startTransition] = useTransition();
  const [selections, setSelections] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const t of topics) {
      if (t.sutradhar_id) initial[t.id] = t.sutradhar_id;
    }
    return initial;
  });

  const orphans = topics.filter((t) => !t.sutradhar_id);
  const assigned = topics.filter((t) => t.sutradhar_id);

  function handleAssign(topicId: string) {
    const sutradharId = selections[topicId];
    if (!sutradharId) {
      alert("Select a Sutradhar first.");
      return;
    }
    startTransition(async () => {
      const result = await assignTopicSutradhar(topicId, sutradharId);
      if (result.error) alert(result.error);
      else window.location.reload();
    });
  }

  function TopicRow({ topic, orphan }: { topic: AdminManagedTopic; orphan: boolean }) {
    return (
      <div className="flex flex-col gap-3 border-t border-charcoal/10 py-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-base font-semibold">{topic.title}</h3>
          <div className="mt-1 flex flex-wrap gap-3 text-xs text-warm-grey">
            <span className="uppercase tracking-wider">{topic.status}</span>
            {orphan ? (
              <span className="text-teal">No Sutradhar</span>
            ) : (
              <span>Sutradhar: {topic.sutradhar_name || "—"}</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selections[topic.id] ?? ""}
            onChange={(e) =>
              setSelections((prev) => ({ ...prev, [topic.id]: e.target.value }))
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
            onClick={() => handleAssign(topic.id)}
            disabled={
              isPending ||
              !selections[topic.id] ||
              selections[topic.id] === (topic.sutradhar_id ?? "")
            }
            className="h-8 cursor-pointer bg-teal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-charcoal disabled:opacity-50"
          >
            {orphan ? "Assign" : "Change"}
          </button>
        </div>
      </div>
    );
  }

  if (topics.length === 0) {
    return <p className="mt-4 text-sm text-warm-grey">No topics yet.</p>;
  }

  return (
    <div className="mt-4 space-y-8">
      <section>
        <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Orphan topics ({orphans.length})
        </h3>
        {orphans.length === 0 ? (
          <p className="mt-3 text-sm text-warm-grey">
            Every topic has a Sutradhar.
          </p>
        ) : (
          orphans.map((t) => <TopicRow key={t.id} topic={t} orphan />)
        )}
      </section>

      <section>
        <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Assigned topics ({assigned.length})
        </h3>
        {assigned.map((t) => (
          <TopicRow key={t.id} topic={t} orphan={false} />
        ))}
      </section>
    </div>
  );
}

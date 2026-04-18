"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { transitionTopicStatus } from "@/lib/actions/topics";
import type { TopicStatus } from "@/lib/types/roles";

const STATUS_LABEL: Record<TopicStatus, string> = {
  proposed: "Proposed",
  approved: "Approved",
  active: "Active",
  mature: "Mature",
  archived: "Archived",
};

interface StatusFormProps {
  topicId: string;
  currentStatus: TopicStatus;
  nextStatuses: TopicStatus[];
}

export function StatusForm({ topicId, currentStatus, nextStatuses }: StatusFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function handleTransition(newStatus: TopicStatus) {
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      const result = await transitionTopicStatus(topicId, newStatus);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(`Status changed to ${STATUS_LABEL[newStatus]}.`);
        router.refresh();
      }
    });
  }

  if (nextStatuses.length === 0) {
    return (
      <p className="text-warm-grey text-sm">
        No further transitions are available from <strong>{STATUS_LABEL[currentStatus]}</strong>.
      </p>
    );
  }

  return (
    <div>
      <p className="text-sm text-warm-grey mb-6">
        Current status:{" "}
        <span className="font-medium text-charcoal">{STATUS_LABEL[currentStatus]}</span>
      </p>

      <div className="flex flex-wrap gap-3">
        {nextStatuses.map((nextStatus) => (
          <button
            key={nextStatus}
            onClick={() => handleTransition(nextStatus)}
            disabled={isPending}
            className="text-xs font-medium uppercase tracking-[0.15em] border border-teal text-teal px-5 py-2.5 transition-colors duration-300 disabled:opacity-40 hover:bg-teal hover:text-alabaster"
          >
            Move to {STATUS_LABEL[nextStatus]}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-xs text-red-600 mt-4">{error}</p>
      )}
      {success && (
        <p className="text-xs text-teal mt-4">{success}</p>
      )}
    </div>
  );
}

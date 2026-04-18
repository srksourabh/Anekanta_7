"use client";

import { useState, useTransition } from "react";
import { rejectTopicApplication } from "@/lib/actions/admin";
import { approveTopicApplication } from "@/lib/actions/topics";

interface Application {
  id: string;
  title: string;
  central_question: string;
  rationale: string;
  category: string | null;
  wants_to_be_sutradhar: boolean;
  sutradhar_motivation: string | null;
  proposed_by_user_id: string;
  profiles: { name: string; email: string } | null;
  created_at: string;
}

export default function TopicApprovals({
  applications,
}: {
  applications: Application[];
}) {
  const [isPending, startTransition] = useTransition();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  function handleApprove(app: Application) {
    const sutradharId = app.wants_to_be_sutradhar
      ? app.proposed_by_user_id
      : app.proposed_by_user_id; // Default to proposer; admin can change later

    startTransition(async () => {
      const result = await approveTopicApplication(app.id, sutradharId);
      if (result.error) alert(result.error);
      else window.location.reload();
    });
  }

  function handleReject(applicationId: string) {
    startTransition(async () => {
      const result = await rejectTopicApplication(applicationId, rejectNote);
      if (result.error) alert(result.error);
      else {
        setRejectId(null);
        setRejectNote("");
        window.location.reload();
      }
    });
  }

  if (applications.length === 0) {
    return (
      <p className="mt-8 text-sm text-warm-grey">No pending topic applications.</p>
    );
  }

  return (
    <div className="mt-8 space-y-0">
      {applications.map((app) => (
        <div
          key={app.id}
          className="border-t border-charcoal/10 py-6"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-serif text-lg font-semibold">{app.title}</h3>
              <p className="mt-1 text-sm text-warm-grey">{app.central_question}</p>
              <p className="mt-2 text-sm text-charcoal">{app.rationale}</p>
              <div className="mt-3 flex gap-4 text-xs text-warm-grey">
                <span>By: {app.profiles?.name || "Unknown"}</span>
                {app.category && <span>Category: {app.category}</span>}
                <span>{new Date(app.created_at).toLocaleDateString()}</span>
              </div>
              {app.wants_to_be_sutradhar && (
                <p className="mt-2 text-xs text-teal">
                  Wants to be Sutradhar: {app.sutradhar_motivation || "Yes"}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleApprove(app)}
                disabled={isPending}
                className="h-8 cursor-pointer bg-teal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-charcoal disabled:opacity-50"
              >
                Approve
              </button>
              <button
                onClick={() =>
                  setRejectId(rejectId === app.id ? null : app.id)
                }
                disabled={isPending}
                className="h-8 cursor-pointer border border-charcoal/20 px-4 text-xs font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-alabaster disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
          {rejectId === app.id && (
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                placeholder="Rejection reason..."
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                className="h-8 flex-1 border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
              />
              <button
                onClick={() => handleReject(app.id)}
                disabled={isPending}
                className="h-8 cursor-pointer bg-charcoal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster disabled:opacity-50"
              >
                Confirm
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { rejectTopicApplication } from "@/lib/actions/admin";
import { approveTopicApplication } from "@/lib/actions/topics";

interface Application {
  id: string;
  title: string;
  central_question: string;
  description: string | null;
  topic_synthesis: string | null;
  rationale: string;
  category: string | null;
  wants_to_be_sutradhar: boolean;
  sutradhar_motivation: string | null;
  proposed_by_user_id: string;
  requested_sutradhar_id: string | null;
  profiles: { name: string; email: string } | null;
  requested: { id: string; name: string; email: string } | null;
  created_at: string;
}

interface Candidate {
  id: string;
  name: string;
  email: string | null;
  global_role: string;
}

function defaultSutradharId(app: Application): string {
  if (app.requested_sutradhar_id) return app.requested_sutradhar_id;
  if (app.requested?.id) return app.requested.id;
  if (app.wants_to_be_sutradhar) return app.proposed_by_user_id;
  return "";
}

export default function TopicApprovals({
  applications,
  candidates,
}: {
  applications: Application[];
  candidates: Candidate[];
}) {
  const [isPending, startTransition] = useTransition();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [assignment, setAssignment] = useState<Record<string, string>>({});

  function handleApprove(app: Application) {
    const sutradharId =
      assignment[app.id] !== undefined
        ? assignment[app.id]
        : "";

    startTransition(async () => {
      const result = await approveTopicApplication(
        app.id,
        sutradharId || null
      );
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
      <p className="mt-8 text-sm text-warm-grey">No pending topic suggestions.</p>
    );
  }

  return (
    <div className="mt-8 space-y-0">
      {applications.map((app) => {
        const suggestedId = defaultSutradharId(app);
        const selected =
          assignment[app.id] !== undefined ? assignment[app.id] : "";
        const suggestedName =
          app.requested?.name ||
          (app.wants_to_be_sutradhar ? app.profiles?.name : null);

        return (
          <div key={app.id} className="border-t border-charcoal/10 py-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-serif text-lg font-semibold">{app.title}</h3>
                <p className="mt-1 text-sm text-warm-grey">{app.central_question}</p>
                {app.description && (
                  <p className="mt-2 text-sm text-charcoal">{app.description}</p>
                )}
                {app.topic_synthesis && (
                  <p className="mt-2 text-sm text-charcoal">
                    <span className="text-xs uppercase tracking-[0.15em] text-teal">
                      Topic synthesis:{" "}
                    </span>
                    {app.topic_synthesis}
                  </p>
                )}
                {app.rationale && app.rationale !== app.description && (
                  <p className="mt-2 text-sm text-warm-grey">{app.rationale}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-warm-grey">
                  <span>Suggested by: {app.profiles?.name || "Unknown"}</span>
                  {app.category && <span>Category: {app.category}</span>}
                  <span>{new Date(app.created_at).toLocaleDateString()}</span>
                </div>
                {suggestedName && (
                  <p className="mt-2 text-xs text-teal">
                    Proposer suggested Sutradhar: {suggestedName}
                    {app.wants_to_be_sutradhar && app.sutradhar_motivation
                      ? ` — ${app.sutradhar_motivation}`
                      : app.wants_to_be_sutradhar
                        ? " (self)"
                        : ""}
                  </p>
                )}
              </div>

              <div className="flex w-full flex-col gap-2 lg:w-72 shrink-0">
                <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                  Assign Sutradhar (optional)
                </label>
                <select
                  value={selected}
                  onChange={(e) =>
                    setAssignment((prev) => ({
                      ...prev,
                      [app.id]: e.target.value,
                    }))
                  }
                  disabled={isPending}
                  className="h-9 border border-charcoal/20 bg-transparent px-2 text-sm focus:border-teal focus:outline-none"
                >
                  <option value="">Leave unassigned — invite later</option>
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name || c.email}
                      {c.global_role === "sutradhar" || c.global_role === "admin"
                        ? ` (${c.global_role})`
                        : ""}
                      {suggestedId === c.id ? " — suggested" : ""}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleApprove(app)}
                    disabled={isPending}
                    className="h-8 flex-1 cursor-pointer bg-teal px-3 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-charcoal disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRejectId(rejectId === app.id ? null : app.id)
                    }
                    disabled={isPending}
                    className="h-8 flex-1 cursor-pointer border border-charcoal/20 px-3 text-xs font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-alabaster disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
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
                  type="button"
                  onClick={() => handleReject(app.id)}
                  disabled={isPending}
                  className="h-8 cursor-pointer bg-charcoal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster disabled:opacity-50"
                >
                  Confirm
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

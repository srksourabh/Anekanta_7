"use client";

import { useState, useTransition } from "react";
import {
  approveSutradharApplication,
  rejectSutradharApplication,
} from "@/lib/actions/admin";

interface Application {
  id: string;
  motivation: string;
  expertise_note: string | null;
  subject_area: string | null;
  suggested_topic_title: string | null;
  suggested_central_question: string | null;
  suggested_description: string | null;
  suggested_topic_synthesis: string | null;
  suggested_rationale: string | null;
  created_at: string;
  profiles: {
    name: string;
    email: string;
    profession: string | null;
    bio: string | null;
    global_role: string;
  } | null;
}

interface AssignableTopic {
  id: string;
  title: string;
  status: string;
}

export default function SutradharApplicationsPanel({
  applications,
  topics,
}: {
  applications: Application[];
  topics: AssignableTopic[];
}) {
  const [isPending, startTransition] = useTransition();
  const [topicChoice, setTopicChoice] = useState<Record<string, string>>({});
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  function handleApprove(app: Application) {
    const choice =
      topicChoice[app.id] ||
      (app.suggested_topic_title ? "create_from_suggestion" : "");
    if (!choice) {
      alert("Select a topic or create from their suggestion.");
      return;
    }

    startTransition(async () => {
      const result = await approveSutradharApplication(app.id, choice);
      if (result.error) alert(result.error);
      else window.location.reload();
    });
  }

  function handleReject(applicationId: string) {
    startTransition(async () => {
      const result = await rejectSutradharApplication(applicationId, rejectNote);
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
      <p className="mt-8 text-sm text-warm-grey">
        No pending Sutradhar applications.
      </p>
    );
  }

  return (
    <div className="mt-8 space-y-0">
      {applications.map((app) => {
        const defaultChoice = app.suggested_topic_title
          ? "create_from_suggestion"
          : "";
        const selected = topicChoice[app.id] ?? defaultChoice;

        return (
          <div key={app.id} className="border-t border-charcoal/10 py-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-serif text-lg font-semibold">
                  {app.profiles?.name || "Unknown"}
                </h3>
                <p className="mt-1 text-xs text-warm-grey">
                  {app.profiles?.email}
                  {app.profiles?.profession
                    ? ` · ${app.profiles.profession}`
                    : ""}
                  {" · "}
                  {new Date(app.created_at).toLocaleDateString()}
                </p>

                {app.subject_area && (
                  <p className="mt-3 text-sm text-charcoal">
                    <span className="text-xs uppercase tracking-[0.15em] text-warm-grey">
                      Subject area:{" "}
                    </span>
                    {app.subject_area}
                  </p>
                )}

                <p className="mt-3 text-sm text-charcoal leading-relaxed">
                  {app.motivation}
                </p>
                {app.expertise_note && (
                  <p className="mt-2 text-sm text-warm-grey">
                    Expertise: {app.expertise_note}
                  </p>
                )}

                {app.suggested_topic_title && (
                  <div className="mt-4 border-l-2 border-teal/40 pl-4">
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-teal">
                      Suggested topic
                    </p>
                    <p className="mt-1 font-serif text-base font-semibold">
                      {app.suggested_topic_title}
                    </p>
                    {app.suggested_central_question && (
                      <p className="mt-1 text-sm text-warm-grey">
                        {app.suggested_central_question}
                      </p>
                    )}
                    {app.suggested_description && (
                      <p className="mt-2 text-sm text-charcoal">
                        {app.suggested_description}
                      </p>
                    )}
                    {app.suggested_topic_synthesis && (
                      <p className="mt-2 text-sm text-charcoal">
                        <span className="text-xs uppercase tracking-[0.15em] text-teal">
                          Topic synthesis:{" "}
                        </span>
                        {app.suggested_topic_synthesis}
                      </p>
                    )}
                    {app.suggested_rationale && (
                      <p className="mt-2 text-sm text-warm-grey">
                        {app.suggested_rationale}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex w-full flex-col gap-2 lg:w-64 shrink-0">
                <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                  Assign topic
                </label>
                <select
                  value={selected}
                  onChange={(e) =>
                    setTopicChoice((prev) => ({
                      ...prev,
                      [app.id]: e.target.value,
                    }))
                  }
                  disabled={isPending}
                  className="h-9 border border-charcoal/20 bg-transparent px-2 text-sm focus:border-teal focus:outline-none"
                >
                  <option value="">Select…</option>
                  {app.suggested_topic_title && (
                    <option value="create_from_suggestion">
                      Create from suggestion
                    </option>
                  )}
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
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

import {
  getPendingTopicApplications,
  getTopicSuggestions,
  getAdminManagedTopics,
} from "@/lib/actions/admin";
import TopicApprovals from "./topic-approvals";
import TopicAssignments from "./topic-assignments";

export default async function AdminTopicsPage() {
  const [pendingResult, suggestionsResult, managedResult] = await Promise.all([
    getPendingTopicApplications(),
    getTopicSuggestions(100),
    getAdminManagedTopics(),
  ]);

  const pending = pendingResult.data || [];
  const suggestions = suggestionsResult.data || [];
  const candidates = managedResult.candidates || [];
  const nonPendingSuggestions = suggestions.filter(
    (s: { status: string }) => s.status !== "pending"
  );

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">Topics</h1>
      <p className="mt-2 text-sm text-warm-grey max-w-prose">
        Drashta suggestions land here for every admin. Pick one up, assign a
        Sutradhar, and approve — or reject with a note.
      </p>

      {(pendingResult.error ||
        suggestionsResult.error ||
        managedResult.error) && (
        <p className="mt-4 text-sm text-red-600">
          {pendingResult.error ||
            suggestionsResult.error ||
            managedResult.error}
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Pending suggestions
          {pending.length > 0 ? ` (${pending.length})` : ""}
        </h2>
        <TopicApprovals applications={pending} candidates={candidates} />
      </section>

      <section className="mt-14">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          All topics
        </h2>
        <TopicAssignments
          topics={managedResult.data || []}
          candidates={candidates}
        />
      </section>

      {nonPendingSuggestions.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
            Past suggestions
          </h2>
          <div className="mt-4 space-y-0">
            {nonPendingSuggestions.map(
              (s: {
                id: string;
                title: string;
                status: string;
                central_question: string;
                created_at: string;
                profiles: { name: string } | null;
              }) => (
                <div
                  key={s.id}
                  className="flex flex-col gap-1 border-t border-charcoal/10 py-3 md:flex-row md:items-baseline md:justify-between"
                >
                  <div>
                    <p className="font-serif text-base font-semibold">
                      {s.title}
                    </p>
                    <p className="text-sm text-warm-grey">
                      {s.central_question}
                    </p>
                    <p className="mt-1 text-xs text-warm-grey">
                      By {s.profiles?.name || "Unknown"} ·{" "}
                      {new Date(s.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
                    {s.status}
                  </span>
                </div>
              )
            )}
          </div>
        </section>
      )}
    </div>
  );
}

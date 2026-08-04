import { getGlobalModerationLog } from "@/lib/actions/admin";

export default async function AdminModerationPage() {
  const { data: log, sutradhars, error } = await getGlobalModerationLog(200);

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">Moderation Log</h1>
      <p className="mt-2 max-w-2xl text-sm text-warm-grey">
        All Sutradhar actions and statement edits, newest first.
      </p>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {sutradhars && sutradhars.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
            Sutradhars
          </h2>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {sutradhars.map((s) => (
              <div key={s.id} className="text-sm">
                <span className="font-medium text-charcoal">{s.name}</span>
                <span className="ml-2 text-xs uppercase tracking-wider text-warm-grey">
                  {s.global_role}
                </span>
                <span className="ml-2 text-xs text-warm-grey">
                  {s.topic_count} topic{s.topic_count === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {log && log.length > 0 ? (
        <div className="mt-10">
          <div className="hidden border-b border-charcoal/20 pb-2 md:flex">
            <span className="w-28 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              When
            </span>
            <span className="w-40 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              Topic
            </span>
            <span className="w-36 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              Action
            </span>
            <span className="w-24 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              Target
            </span>
            <span className="w-36 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              By
            </span>
            <span className="flex-1 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              Detail
            </span>
          </div>
          {log.map((event) => (
            <div
              key={event.id}
              className="flex flex-col border-t border-charcoal/10 py-3 md:flex-row md:items-center"
            >
              <span className="w-28 text-xs text-warm-grey">
                {new Date(event.created_at).toLocaleString()}
              </span>
              <span className="w-40 truncate text-sm text-charcoal">
                {event.topic_title || "—"}
              </span>
              <span className="w-36 text-sm font-medium text-charcoal">
                {event.action}
              </span>
              <span className="w-24 text-xs text-warm-grey">
                {event.target_type}
              </span>
              <span className="w-36 text-sm text-charcoal">
                {event.actor_name || "—"}
                {event.actor_role ? (
                  <span className="ml-1 text-xs text-warm-grey">
                    ({event.actor_role})
                  </span>
                ) : null}
              </span>
              <span className="flex-1 truncate text-sm italic text-warm-grey">
                {event.reason || "—"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-8 text-sm text-warm-grey">
          No moderation actions or edits recorded yet.
        </p>
      )}
    </div>
  );
}

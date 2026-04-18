import { getGlobalModerationLog } from "@/lib/actions/admin";

export default async function AdminModerationPage() {
  const { data: log, error } = await getGlobalModerationLog(100);

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">Moderation Log</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {log && log.length > 0 ? (
        <div className="mt-8">
          <div className="hidden border-b border-charcoal/20 pb-2 md:flex">
            <span className="w-24 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">Date</span>
            <span className="w-40 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">Topic</span>
            <span className="w-28 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">Action</span>
            <span className="w-24 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">Target</span>
            <span className="w-32 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">By</span>
            <span className="flex-1 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">Reason</span>
          </div>
          {(log as Record<string, unknown>[]).map((event) => (
            <div
              key={event.id as string}
              className="flex flex-col border-t border-charcoal/10 py-3 md:flex-row md:items-center"
            >
              <span className="w-24 text-xs text-warm-grey">
                {new Date(event.created_at as string).toLocaleDateString()}
              </span>
              <span className="w-40 truncate text-sm text-charcoal">
                {(event.topics as { title: string } | null)?.title || "—"}
              </span>
              <span className="w-28 text-sm font-medium text-charcoal">
                {String(event.action)}
              </span>
              <span className="w-24 text-xs text-warm-grey">
                {String(event.target_type)}
              </span>
              <span className="w-32 text-sm text-charcoal">
                {(event.profiles as { name: string } | null)?.name || "—"}
              </span>
              <span className="flex-1 text-sm italic text-warm-grey">
                {event.reason ? String(event.reason) : "—"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-8 text-sm text-warm-grey">No moderation actions recorded yet.</p>
      )}
    </div>
  );
}

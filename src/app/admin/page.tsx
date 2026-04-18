import { getAdminStats, getGlobalModerationLog } from "@/lib/actions/admin";

export default async function AdminDashboard() {
  const [statsResult, logResult] = await Promise.all([
    getAdminStats(),
    getGlobalModerationLog(10),
  ]);

  const stats = statsResult.data;
  const log = logResult.data;

  const statItems = stats
    ? [
        { label: "Total Users", value: stats.totalUsers },
        { label: "Pending Sutradhar Apps", value: stats.pendingSutradharApps },
        { label: "Pending Topic Apps", value: stats.pendingTopicApps },
        { label: "Active Topics", value: stats.activeTopics },
        { label: "Total Statements", value: stats.totalStatements },
      ]
    : [];

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">Admin Dashboard</h1>

      <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-5">
        {statItems.map((item) => (
          <div key={item.label} className="border-t border-charcoal/10 pt-4">
            <p className="text-3xl font-semibold text-charcoal">{item.value}</p>
            <p className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Recent Moderation Actions
        </h2>
        {log && log.length > 0 ? (
          <div className="mt-4 space-y-0">
            {log.map((event: Record<string, unknown>) => (
              <div
                key={event.id as string}
                className="flex items-baseline justify-between border-t border-charcoal/10 py-3"
              >
                <div className="flex-1">
                  <span className="text-sm font-medium text-charcoal">
                    {String(event.action)}
                  </span>
                  <span className="ml-2 text-sm text-warm-grey">
                    on {String(event.target_type)}
                  </span>
                  {event.reason ? (
                    <span className="ml-2 text-sm italic text-warm-grey">
                      — {String(event.reason)}
                    </span>
                  ) : null}
                </div>
                <span className="text-xs text-warm-grey">
                  {new Date(event.created_at as string).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-warm-grey">No moderation actions yet.</p>
        )}
      </div>
    </div>
  );
}

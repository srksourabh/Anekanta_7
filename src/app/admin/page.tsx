import Link from "next/link";
import { getAdminStats, getGlobalModerationLog } from "@/lib/actions/admin";

export default async function AdminDashboard() {
  const [statsResult, logResult] = await Promise.all([
    getAdminStats(),
    getGlobalModerationLog(8),
  ]);

  const stats = statsResult.data;
  const log = logResult.data;

  const primary = stats
    ? [
        { label: "Users", value: stats.totalUsers },
        { label: "Sutradhars", value: stats.sutradharUsers },
        { label: "Active", value: stats.activeTopics },
        { label: "Orphans", value: stats.orphanTopics },
        { label: "Suggestions", value: stats.pendingTopicApps },
        { label: "Statements", value: stats.totalStatements },
      ]
    : [];

  const secondary = stats
    ? [
        { label: "Admins", value: stats.adminUsers },
        { label: "Approved topics", value: stats.approvedTopics },
        { label: "Closed", value: stats.closedTopics },
        { label: "Sutradhar apps", value: stats.pendingSutradharApps },
      ]
    : [];

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">Admin Dashboard</h1>

      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-charcoal/10 pt-4">
        {primary.map((item) => (
          <div key={item.label} className="min-w-[4.5rem]">
            <p className="text-2xl font-semibold tabular-nums text-charcoal">
              {item.value}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      {secondary.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-warm-grey">
          {secondary.map((item) => (
            <span key={item.label}>
              {item.label}:{" "}
              <span className="font-medium text-charcoal">{item.value}</span>
            </span>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3 text-xs font-medium uppercase tracking-[0.2em]">
        <Link
          href="/admin/applications"
          className="text-teal hover:text-charcoal"
        >
          Pending Sutradhars
          {stats && stats.pendingSutradharApps > 0
            ? ` (${stats.pendingSutradharApps})`
            : ""}
        </Link>
        <Link href="/admin/topics" className="text-teal hover:text-charcoal">
          Topic suggestions
          {stats && stats.pendingTopicApps > 0
            ? ` (${stats.pendingTopicApps})`
            : ""}
        </Link>
        <Link href="/admin/activity" className="text-teal hover:text-charcoal">
          Activity log
        </Link>
        <Link href="/admin/moderation" className="text-teal hover:text-charcoal">
          Full moderation log
        </Link>
        <Link href="/admin/users" className="text-teal hover:text-charcoal">
          Users
        </Link>
        <Link href="/admin/settings" className="text-teal hover:text-charcoal">
          Settings
        </Link>
      </div>

      <div className="mt-10">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Recent activity
        </h2>
        {log && log.length > 0 ? (
          <div className="mt-3 space-y-0">
            {log.map((event) => (
              <div
                key={event.id}
                className="flex items-baseline justify-between gap-4 border-t border-charcoal/10 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-medium text-charcoal">
                    {event.action}
                  </span>
                  <span className="ml-2 text-sm text-warm-grey">
                    {event.topic_title || event.target_type}
                  </span>
                  {event.actor_name ? (
                    <span className="ml-2 text-xs text-warm-grey">
                      by {event.actor_name}
                    </span>
                  ) : null}
                </div>
                <span className="shrink-0 text-xs text-warm-grey">
                  {new Date(event.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-warm-grey">No activity recorded yet.</p>
        )}
      </div>
    </div>
  );
}

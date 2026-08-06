import { getAdminUserActivityLog } from "@/lib/actions/admin";
import ActivityLogPanel from "./activity-log-panel";

export default async function AdminActivityPage() {
  const { data, users, error } = await getAdminUserActivityLog(3000);

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">Activity Log</h1>
      <p className="mt-2 max-w-2xl text-sm text-warm-grey">
        All user activity across the platform — signups, contributions, writings,
        applications, invitations, and moderation — grouped by week, month, or
        year. Export the current filtered view as CSV.
      </p>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <ActivityLogPanel events={data ?? []} users={users ?? []} />
    </div>
  );
}

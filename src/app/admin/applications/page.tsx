import {
  getAssignableTopics,
  getPendingSutradharApplications,
} from "@/lib/actions/admin";
import SutradharApplicationsPanel from "./applications-panel";

export default async function AdminApplicationsPage() {
  const [appsResult, topicsResult] = await Promise.all([
    getPendingSutradharApplications(),
    getAssignableTopics(),
  ]);

  const applications = appsResult.data || [];
  const topics = topicsResult.data || [];

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">
        Pending Sutradhars
      </h1>
      <p className="mt-2 text-sm text-warm-grey max-w-prose">
        Applications to become a Sutradhar, each with a suggested subject and
        topic. Approve by creating their suggested topic or assigning an
        existing one.
      </p>

      {(appsResult.error || topicsResult.error) && (
        <p className="mt-4 text-sm text-red-600">
          {appsResult.error || topicsResult.error}
        </p>
      )}

      <SutradharApplicationsPanel
        applications={applications}
        topics={topics}
      />
    </div>
  );
}

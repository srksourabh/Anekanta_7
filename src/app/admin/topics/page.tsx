import { getPendingTopicApplications } from "@/lib/actions/admin";
import TopicApprovals from "./topic-approvals";

export default async function AdminTopicsPage() {
  const { data: applications, error } = await getPendingTopicApplications();

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">Topic Approvals</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <TopicApprovals applications={applications || []} />
    </div>
  );
}

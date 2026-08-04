import { getAllUsers, getInviteContext } from "@/lib/actions/admin";
import UsersTable from "./users-table";

export default async function AdminUsersPage() {
  const [{ data: users, error }, inviteCtx] = await Promise.all([
    getAllUsers(),
    getInviteContext(),
  ]);

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">User Management</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {inviteCtx.error && (
        <p className="mt-4 text-sm text-red-600">{inviteCtx.error}</p>
      )}
      <UsersTable
        users={users || []}
        inviteSenderName={inviteCtx.data?.senderName ?? "Anekanta Curator"}
        inviteTopics={inviteCtx.data?.topics ?? []}
        appUrl={inviteCtx.data?.appUrl ?? "https://anekanta-7.vercel.app"}
      />
    </div>
  );
}

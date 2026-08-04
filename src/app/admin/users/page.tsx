import {
  getAllUsers,
  getInviteContext,
  getDrashtaInviteContext,
  getAssignableTopicsForPromotion,
} from "@/lib/actions/admin";
import UsersTable from "./users-table";

export default async function AdminUsersPage() {
  const [{ data: users, error }, inviteCtx, drashtaCtx, assignable] =
    await Promise.all([
      getAllUsers(),
      getInviteContext(),
      getDrashtaInviteContext(),
      getAssignableTopicsForPromotion(),
    ]);

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">User Management</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {inviteCtx.error && (
        <p className="mt-4 text-sm text-red-600">{inviteCtx.error}</p>
      )}
      {assignable.error && (
        <p className="mt-4 text-sm text-red-600">{assignable.error}</p>
      )}
      <UsersTable
        users={users || []}
        inviteSenderName={inviteCtx.data?.senderName ?? "Anekanta Curator"}
        inviteTopics={inviteCtx.data?.topics ?? []}
        appUrl={inviteCtx.data?.appUrl ?? "https://anekanta-7.vercel.app"}
        drashtaSenderName={drashtaCtx.data?.senderName ?? "Anekanta Sutradhar"}
        drashtaTopics={drashtaCtx.data?.topics ?? []}
        assignableTopics={assignable.data ?? []}
      />
    </div>
  );
}

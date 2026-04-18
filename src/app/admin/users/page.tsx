import { getAllUsers } from "@/lib/actions/admin";
import UsersTable from "./users-table";

export default async function AdminUsersPage() {
  const { data: users, error } = await getAllUsers();

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">User Management</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <UsersTable users={users || []} />
    </div>
  );
}

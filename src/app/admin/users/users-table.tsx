"use client";

import { useState, useTransition } from "react";
import { changeUserRole } from "@/lib/actions/admin";
import type { GlobalRole } from "@/lib/types/roles";
import {
  SutradharInviteForm,
  type InviteTopicOption,
} from "@/components/sutradhar/sutradhar-invite-form";
import { DrashtaInviteForm } from "@/components/sutradhar/drashta-invite-form";

interface User {
  id: string;
  name: string;
  email: string;
  global_role: string;
  profession: string | null;
  created_at: string;
}

const ROLES: GlobalRole[] = ["user", "pending_sutradhar", "sutradhar", "admin"];

interface UsersTableProps {
  users: User[];
  inviteSenderName: string;
  inviteTopics: InviteTopicOption[];
  appUrl: string;
  drashtaSenderName: string;
  drashtaTopics: InviteTopicOption[];
}

export default function UsersTable({
  users,
  inviteSenderName,
  inviteTopics,
  appUrl,
  drashtaSenderName,
  drashtaTopics,
}: UsersTableProps) {
  const [filter, setFilter] = useState("");
  const [isPending, startTransition] = useTransition();

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(filter.toLowerCase()) ||
      u.email.toLowerCase().includes(filter.toLowerCase())
  );

  function handleRoleChange(userId: string, newRole: GlobalRole) {
    startTransition(async () => {
      const result = await changeUserRole(userId, newRole);
      if (result.error) alert(result.error);
      else window.location.reload();
    });
  }

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between gap-4">
        <input
          type="text"
          placeholder="Filter by name or email..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-10 w-64 border-b border-charcoal/20 bg-transparent px-0 text-sm text-charcoal placeholder:text-warm-grey focus:border-teal focus:outline-none"
        />
      </div>

      <div className="mt-6 space-y-8">
        <div>
          <h2 className="font-serif text-xl text-charcoal mb-1">Invite Sutradhar</h2>
          <p className="text-sm text-warm-grey mb-2 max-w-[65ch]">
            Admin only. Sends the Sutradhar invitation email with apply and sign-in links.
          </p>
          <SutradharInviteForm
            senderName={inviteSenderName}
            topics={inviteTopics}
            appUrl={appUrl}
          />
        </div>

        <div>
          <h2 className="font-serif text-xl text-charcoal mb-1">Invite Drashta</h2>
          <p className="text-sm text-warm-grey mb-2 max-w-[65ch]">
            Invite a contributor onto a topic. Existing accounts are also assigned the
            Drashta role on that topic.
          </p>
          <DrashtaInviteForm
            senderName={drashtaSenderName}
            topics={drashtaTopics}
            appUrl={appUrl}
          />
        </div>
      </div>

      <div className="mt-6">
        {filtered.map((user) => (
          <div
            key={user.id}
            className="flex items-center justify-between border-t border-charcoal/10 py-3"
          >
            <div className="flex-1">
              <p className="text-sm font-medium text-charcoal">{user.name || "—"}</p>
              <p className="text-xs text-warm-grey">{user.email}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-warm-grey">
                {new Date(user.created_at).toLocaleDateString()}
              </span>
              <select
                value={user.global_role}
                onChange={(e) =>
                  handleRoleChange(user.id, e.target.value as GlobalRole)
                }
                disabled={isPending}
                className="h-8 cursor-pointer border border-charcoal/20 bg-transparent px-2 text-xs text-charcoal focus:border-teal focus:outline-none"
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="py-4 text-sm text-warm-grey">No users found.</p>
        )}
      </div>
    </div>
  );
}

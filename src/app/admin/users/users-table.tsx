"use client";

import { useState, useTransition } from "react";
import { changeUserRole, sendSutradharInvitation } from "@/lib/actions/admin";
import type { GlobalRole } from "@/lib/types/roles";

interface User {
  id: string;
  name: string;
  email: string;
  global_role: string;
  profession: string | null;
  created_at: string;
}

const ROLES: GlobalRole[] = ["user", "pending_sutradhar", "sutradhar", "admin"];

export default function UsersTable({ users }: { users: User[] }) {
  const [filter, setFilter] = useState("");
  const [isPending, startTransition] = useTransition();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteNote, setInviteNote] = useState("");
  const [inviteMsg, setInviteMsg] = useState("");
  const [showInvite, setShowInvite] = useState(false);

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

  function handleInvite() {
    if (!inviteEmail) return;
    startTransition(async () => {
      const result = await sendSutradharInvitation(inviteEmail, inviteNote);
      if (result.error) setInviteMsg(result.error);
      else {
        setInviteMsg(
          (result as { data?: { message?: string } }).data?.message || "Invitation sent."
        );
        setInviteEmail("");
        setInviteNote("");
      }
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
        <button
          onClick={() => setShowInvite(!showInvite)}
          className="cursor-pointer text-xs font-medium uppercase tracking-[0.2em] text-teal transition-colors duration-300 hover:text-charcoal"
        >
          {showInvite ? "Cancel" : "Invite Sutradhar"}
        </button>
      </div>

      {showInvite && (
        <div className="mt-4 border-t border-charcoal/10 pt-4">
          <div className="flex gap-4">
            <input
              type="email"
              placeholder="Email address"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="h-10 flex-1 border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
            />
            <input
              type="text"
              placeholder="Note (optional)"
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              className="h-10 flex-1 border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
            />
            <button
              onClick={handleInvite}
              disabled={isPending}
              className="h-10 cursor-pointer bg-charcoal px-6 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-teal disabled:opacity-50"
            >
              Send
            </button>
          </div>
          {inviteMsg && (
            <p className="mt-2 text-sm text-warm-grey">{inviteMsg}</p>
          )}
        </div>
      )}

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

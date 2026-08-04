"use client";

import { useState, useTransition } from "react";
import { changeUserRole } from "@/lib/actions/admin";
import type { AssignableTopicOption } from "@/lib/actions/admin";
import type { GlobalRole } from "@/lib/types/roles";
import {
  SutradharInviteForm,
  type InviteTopicOption,
} from "@/components/sutradhar/sutradhar-invite-form";
import { DrashtaInviteForm } from "@/components/sutradhar/drashta-invite-form";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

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
  assignableTopics: AssignableTopicOption[];
}

export default function UsersTable({
  users,
  inviteSenderName,
  inviteTopics,
  appUrl,
  drashtaSenderName,
  drashtaTopics,
  assignableTopics,
}: UsersTableProps) {
  const { locale } = usePreferences();
  const [filter, setFilter] = useState("");
  const [isPending, startTransition] = useTransition();
  const [promoteUser, setPromoteUser] = useState<User | null>(null);
  const [promoteTopicId, setPromoteTopicId] = useState("");

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(filter.toLowerCase()) ||
      u.email.toLowerCase().includes(filter.toLowerCase())
  );

  function handleRoleSelect(user: User, newRole: GlobalRole) {
    if (newRole === user.global_role) return;

    if (
      newRole === "sutradhar" &&
      user.global_role !== "sutradhar" &&
      user.global_role !== "admin"
    ) {
      setPromoteUser(user);
      setPromoteTopicId("");
      return;
    }

    startTransition(async () => {
      const result = await changeUserRole(user.id, newRole);
      if (result.error) alert(result.error);
      else window.location.reload();
    });
  }

  function confirmPromote() {
    if (!promoteUser || !promoteTopicId) {
      alert(t(locale, "adminErrors.topicRequired"));
      return;
    }

    const topic = assignableTopics.find((x) => x.id === promoteTopicId);
    if (topic && !topic.is_orphan && topic.sutradhar_id) {
      const ok = window.confirm(
        t(locale, "adminErrors.reassignConfirm").replace(
          "{name}",
          topic.sutradhar_name || "another Sutradhar"
        )
      );
      if (!ok) return;
    }

    startTransition(async () => {
      const result = await changeUserRole(promoteUser.id, "sutradhar", {
        topicId: promoteTopicId,
      });
      if (result.error) alert(result.error);
      else {
        setPromoteUser(null);
        setPromoteTopicId("");
        window.location.reload();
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

      {promoteUser && (
        <div className="mt-6 border border-teal/30 bg-teal/5 p-4">
          <p className="font-serif text-lg text-charcoal">
            Promote {promoteUser.name || promoteUser.email} to Sutradhar
          </p>
          <p className="mt-1 text-sm text-warm-grey max-w-[65ch]">
            {t(locale, "adminErrors.topicRequiredHint")}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <select
              value={promoteTopicId}
              onChange={(e) => setPromoteTopicId(e.target.value)}
              disabled={isPending}
              className="h-9 min-w-[16rem] border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
            >
              <option value="">Select a topic…</option>
              {assignableTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.is_orphan
                    ? `${topic.title} (no Sutradhar)`
                    : `${topic.title} — currently ${topic.sutradhar_name || "assigned"}`}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={confirmPromote}
              disabled={isPending || !promoteTopicId}
              className="h-9 cursor-pointer bg-teal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-charcoal disabled:opacity-50"
            >
              Confirm promote
            </button>
            <button
              type="button"
              onClick={() => {
                setPromoteUser(null);
                setPromoteTopicId("");
              }}
              disabled={isPending}
              className="h-9 cursor-pointer border border-charcoal/20 px-4 text-xs font-medium uppercase tracking-[0.2em] text-charcoal disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
          {assignableTopics.length === 0 && (
            <p className="mt-2 text-sm text-red-600">
              No topics available. Create or approve a topic first.
            </p>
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
                value={
                  promoteUser?.id === user.id ? "sutradhar" : user.global_role
                }
                onChange={(e) =>
                  handleRoleSelect(user, e.target.value as GlobalRole)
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

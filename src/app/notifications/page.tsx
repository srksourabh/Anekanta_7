import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  getMyNotifications,
  type AppNotification,
} from "@/lib/actions/notifications";
import { MarkAllReadButton } from "./mark-all-read-button";

import { noIndexRobots } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Notifications",
  robots: noIndexRobots,
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const TYPE_LABEL: Record<string, string> = {
  sutradhar_invite: "Sutradhar invitation",
  drashta_invite: "Drashta invitation",
  contribution_new: "New contribution",
  application_decision: "Application",
  moderation_action: "Moderation",
  topic_status: "Topic update",
  synthesis_published: "Synthesis",
  analysis_ready: "Analysis",
  system: "System",
};

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const result = await getMyNotifications(100);
  const items: AppNotification[] = result.data ?? [];

  return (
    <main className="max-w-[800px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Inbox
      </span>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <h1 className="font-serif text-3xl font-normal text-charcoal mb-2">
            Notification center
          </h1>
          <p className="text-warm-grey text-base max-w-[65ch]">
            Invitations, moderation notes, contributions, and published analysis
            from Admins and Sutradhars.
          </p>
        </div>
        <MarkAllReadButton />
      </div>

      {result.error && (
        <p className="text-sm text-warm-grey mb-6">
          Could not load notifications ({result.error}). Ensure the notifications
          migration has been applied.
        </p>
      )}

      {items.length === 0 && !result.error && (
        <p className="text-sm text-warm-grey">No notifications yet.</p>
      )}

      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.id}
            className={`border border-charcoal/10 p-5 ${
              !item.read_at ? "bg-teal-light/30" : ""
            }`}
          >
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-warm-grey mb-2">
              <span className="uppercase tracking-[0.15em] text-teal">
                {TYPE_LABEL[item.type] ?? item.type}
              </span>
              <span>{formatDate(item.created_at)}</span>
            </div>
            <h2 className="font-serif text-lg text-charcoal mb-1">{item.title}</h2>
            {item.body && (
              <p className="text-sm text-warm-grey mb-3 max-w-[65ch]">{item.body}</p>
            )}
            {item.href && (
              <Link
                href={item.href}
                className="text-xs font-medium uppercase tracking-[0.15em] text-teal hover:text-charcoal transition-colors"
              >
                Open
              </Link>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

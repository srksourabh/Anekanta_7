"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAllNotificationsRead } from "@/lib/actions/notifications";

export function MarkAllReadButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          await markAllNotificationsRead();
          router.refresh();
        });
      }}
      className="text-xs font-medium uppercase tracking-[0.15em] text-teal border border-teal px-4 py-2 transition-colors hover:bg-teal hover:text-alabaster disabled:opacity-50"
    >
      {pending ? "Updating…" : "Mark all read"}
    </button>
  );
}

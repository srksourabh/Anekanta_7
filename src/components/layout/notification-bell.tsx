"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "@/lib/actions/notifications";

function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

const POLL_MS = 120_000;

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const lastFetchRef = useRef(0);

  const load = useCallback((force = false) => {
    if (
      !force &&
      lastFetchRef.current > 0 &&
      Date.now() - lastFetchRef.current < 15_000
    ) {
      return;
    }

    startTransition(async () => {
      const result = await getMyNotifications(25);
      lastFetchRef.current = Date.now();
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      setItems(result.data ?? []);
      setUnreadCount(result.unreadCount);
    });
  }, []);

  useEffect(() => {
    load(true);

    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);

    function onVisibility() {
      if (document.visibilityState === "visible") load();
    }

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) load();
  }

  async function handleOpenItem(item: AppNotification) {
    if (!item.read_at) {
      await markNotificationRead(item.id);
      setItems((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, read_at: new Date().toISOString() } : n
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);
  }

  async function handleMarkAll() {
    await markAllNotificationsRead();
    setItems((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))
    );
    setUnreadCount(0);
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="nav-chip relative flex h-8 w-8 items-center justify-center border border-charcoal/20 text-warm-grey transition-colors duration-200 hover:text-charcoal dark:border-alabaster/20 dark:hover:text-alabaster cursor-pointer"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell size={15} strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center bg-teal px-1 text-[9px] font-medium text-alabaster">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notification center"
          className="floating-nav-panel absolute right-0 top-[calc(100%+0.6rem)] z-[60] w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden border border-charcoal/10 bg-[#F9F8F6] shadow-[0_16px_48px_rgba(26,26,26,0.18)] dark:border-white/15 dark:bg-[#1E1D1B] dark:shadow-[0_16px_48px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-center justify-between border-b border-charcoal/10 px-4 py-3 dark:border-white/10">
            <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey dark:text-[#A09A94]">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-[11px] text-teal hover:text-charcoal dark:hover:text-[#F9F8F6] cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[22rem] overflow-y-auto">
            {pending && items.length === 0 && (
              <p className="px-4 py-6 text-sm text-warm-grey dark:text-[#A09A94]">
                Loading…
              </p>
            )}
            {error && (
              <p className="px-4 py-6 text-sm text-warm-grey dark:text-[#A09A94]">
                Could not load notifications. Apply the latest database migration
                if this persists.
              </p>
            )}
            {!error && !pending && items.length === 0 && (
              <p className="px-4 py-6 text-sm text-warm-grey dark:text-[#A09A94]">
                No notifications yet.
              </p>
            )}
            {items.map((item) => {
              const content = (
                <div
                  className={`border-b border-charcoal/5 px-4 py-3 transition-colors hover:bg-taupe/40 dark:border-white/10 dark:hover:bg-white/5 ${
                    !item.read_at ? "bg-teal-light/40 dark:bg-teal/15" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-[#1A1A1A] dark:text-[#F9F8F6] leading-snug">
                      {item.title}
                    </p>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-warm-grey dark:text-[#A09A94]">
                      {formatRelative(item.created_at)}
                    </span>
                  </div>
                  {item.body && (
                    <p className="mt-1 text-xs text-warm-grey line-clamp-2 dark:text-[#A09A94]">
                      {item.body}
                    </p>
                  )}
                </div>
              );

              if (item.href) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => handleOpenItem(item)}
                    className="block"
                  >
                    {content}
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  className="block w-full text-left cursor-pointer"
                  onClick={() => handleOpenItem(item)}
                >
                  {content}
                </button>
              );
            })}
          </div>

          <div className="border-t border-charcoal/10 px-4 py-2.5 dark:border-white/10">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="text-[11px] font-medium uppercase tracking-[0.15em] text-teal hover:text-charcoal dark:hover:text-[#F9F8F6]"
            >
              Open notification center
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import type {
  ActivitySegment,
  AdminUserActivityEvent,
} from "@/lib/actions/admin";
import {
  formatSegmentLabel,
  getSegmentKey,
} from "@/lib/activity-segments";
import { downloadCsv, rowsToCsv } from "@/lib/csv";

type UserOption = { id: string; name: string; email: string | null };

const SEGMENTS: { id: ActivitySegment; label: string }[] = [
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
];

export default function ActivityLogPanel({
  events,
  users,
}: {
  events: AdminUserActivityEvent[];
  users: UserOption[];
}) {
  const [segment, setSegment] = useState<ActivitySegment>("week");
  const [userId, setUserId] = useState("");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (userId && e.performed_by !== userId) return false;
      if (!q) return true;
      const hay = [
        e.action,
        e.target_type,
        e.topic_title,
        e.actor_name,
        e.actor_email,
        e.reason,
        e.source,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [events, userId, query]);

  const groups = useMemo(() => {
    const map = new Map<string, AdminUserActivityEvent[]>();
    for (const event of filtered) {
      const key = getSegmentKey(event.created_at, segment);
      const list = map.get(key);
      if (list) list.push(event);
      else map.set(key, [event]);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered, segment]);

  function handleExport() {
    const csv = rowsToCsv(
      [
        "when",
        "segment",
        "user",
        "email",
        "role",
        "action",
        "target_type",
        "topic",
        "detail",
        "source",
      ],
      filtered.map((e) => [
        new Date(e.created_at).toISOString(),
        getSegmentKey(e.created_at, segment),
        e.actor_name,
        e.actor_email,
        e.actor_role,
        e.action,
        e.target_type,
        e.topic_title,
        e.reason,
        e.source,
      ])
    );
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`anekanta-activity-${segment}-${stamp}.csv`, csv);
  }

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {SEGMENTS.map((s) => {
            const selected = segment === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSegment(s.id)}
                className={`cursor-pointer px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors duration-300 ${
                  selected
                    ? "bg-charcoal text-alabaster"
                    : "bg-transparent text-warm-grey hover:text-charcoal"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block min-w-[12rem]">
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
              User
            </span>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="mt-1 h-9 w-full border border-charcoal/20 bg-transparent px-2 text-sm focus:border-teal focus:outline-none"
            >
              <option value="">All users</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                  {u.email ? ` (${u.email})` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-[14rem] flex-1">
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
              Search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Action, topic, detail…"
              className="mt-1 h-9 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="h-9 cursor-pointer border border-charcoal px-4 text-[10px] font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-alabaster disabled:opacity-40"
          >
            Export CSV
          </button>
        </div>
      </div>

      <p className="mt-4 text-xs text-warm-grey">
        {filtered.length} event{filtered.length === 1 ? "" : "s"}
        {userId ? " for selected user" : ""} · grouped by {segment}
      </p>

      {groups.length === 0 ? (
        <p className="mt-8 text-sm text-warm-grey">No activity matches these filters.</p>
      ) : (
        <div className="mt-6 space-y-10">
          {groups.map(([key, items]) => (
            <section key={key}>
              <div className="flex items-baseline justify-between gap-4 border-b border-charcoal/20 pb-2">
                <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-charcoal">
                  {formatSegmentLabel(key, segment)}
                </h2>
                <span className="text-xs tabular-nums text-warm-grey">
                  {items.length}
                </span>
              </div>

              <div className="mt-1">
                <div className="hidden border-b border-charcoal/10 pb-2 pt-3 md:flex">
                  <span className="w-36 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                    When
                  </span>
                  <span className="w-44 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                    User
                  </span>
                  <span className="w-36 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                    Action
                  </span>
                  <span className="w-40 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                    Topic
                  </span>
                  <span className="flex-1 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
                    Detail
                  </span>
                </div>

                {items.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-col border-t border-charcoal/10 py-3 md:flex-row md:items-center"
                  >
                    <span className="w-36 text-xs text-warm-grey">
                      {new Date(event.created_at).toLocaleString()}
                    </span>
                    <span className="w-44 truncate text-sm text-charcoal">
                      {event.actor_name || "—"}
                      {event.actor_role ? (
                        <span className="ml-1 text-xs text-warm-grey">
                          ({event.actor_role})
                        </span>
                      ) : null}
                    </span>
                    <span className="w-36 text-sm font-medium text-charcoal">
                      {event.action}
                      <span className="ml-1 text-xs font-normal text-warm-grey">
                        {event.target_type}
                      </span>
                    </span>
                    <span className="w-40 truncate text-sm text-charcoal">
                      {event.topic_title || "—"}
                    </span>
                    <span className="flex-1 truncate text-sm italic text-warm-grey">
                      {event.reason || "—"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

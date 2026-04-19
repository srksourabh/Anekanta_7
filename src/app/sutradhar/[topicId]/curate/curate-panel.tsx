"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleFeatured, moveStatement, setStatementVisibility } from "@/lib/actions/statements";
import type { LensType } from "@/lib/types/lenses";
import type { ModerationEvent } from "@/lib/actions/moderation";

interface CurateStatementProps {
  statementId: string;
  authorName: string;
  shortText: string;
  lensName: string;
  currentLensId: number;
  isFeatured: boolean;
  status: "visible" | "hidden" | "deleted";
  allLenses: LensType[];
}

export function CurateStatement({
  statementId,
  authorName,
  shortText,
  lensName,
  currentLensId,
  isFeatured,
  status,
  allLenses,
}: CurateStatementProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [hideReason, setHideReason] = useState("");
  const [showHideInput, setShowHideInput] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFeatureToggle() {
    setError(null);
    startTransition(async () => {
      const result = await toggleFeatured(statementId);
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  function handleMoveLens(e: React.ChangeEvent<HTMLSelectElement>) {
    const newLensId = Number(e.target.value);
    if (newLensId === currentLensId) return;

    setError(null);
    startTransition(async () => {
      const result = await moveStatement(statementId, newLensId);
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  function handleHideSubmit() {
    if (!hideReason.trim()) {
      setError("Please provide a reason before hiding.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await setStatementVisibility(statementId, false, hideReason.trim());
      if (result.error) {
        setError(result.error);
      } else {
        setShowHideInput(false);
        setHideReason("");
        router.refresh();
      }
    });
  }

  function handleUnhide() {
    setError(null);
    startTransition(async () => {
      const result = await setStatementVisibility(statementId, true, "restored by sutradhar");
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div
      className={`border p-5 ${
        status === "hidden"
          ? "border-charcoal/10 opacity-60"
          : "border-charcoal/10"
      }`}
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
            {lensName}
          </span>
          {status === "hidden" && (
            <span className="ml-3 text-xs font-medium uppercase tracking-[0.15em] text-warm-grey bg-taupe px-2 py-0.5">
              Hidden
            </span>
          )}
          {isFeatured && (
            <span className="ml-3 text-xs font-medium uppercase tracking-[0.15em] text-teal bg-teal-light px-2 py-0.5">
              Featured
            </span>
          )}
        </div>
        <span className="text-xs text-warm-grey shrink-0">{authorName}</span>
      </div>

      <p className="text-sm text-charcoal leading-relaxed mb-4">{shortText}</p>

      {error && (
        <p className="text-xs text-red-600 mb-3">{error}</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {/* Feature toggle */}
        <button
          onClick={handleFeatureToggle}
          disabled={isPending || status === "hidden"}
          className="text-xs font-medium uppercase tracking-[0.15em] border px-3 py-1.5 transition-colors duration-300 disabled:opacity-40
            border-teal text-teal hover:bg-teal hover:text-alabaster"
        >
          {isFeatured ? "Unfeature" : "Feature"}
        </button>

        {/* Move lens */}
        <select
          onChange={handleMoveLens}
          value={currentLensId}
          disabled={isPending}
          className="text-xs text-warm-grey border border-charcoal/20 bg-alabaster px-2 py-1.5 disabled:opacity-40 cursor-pointer"
        >
          {allLenses.map((lens) => (
            <option key={lens.id} value={lens.id}>
              Move to: {lens.name_en}
            </option>
          ))}
        </select>

        {/* Hide / Unhide */}
        {status === "hidden" ? (
          <button
            onClick={handleUnhide}
            disabled={isPending}
            className="text-xs font-medium uppercase tracking-[0.15em] border border-charcoal/20 text-warm-grey px-3 py-1.5 transition-colors duration-300 disabled:opacity-40 hover:border-charcoal hover:text-charcoal"
          >
            Unhide
          </button>
        ) : (
          <>
            {!showHideInput ? (
              <button
                onClick={() => setShowHideInput(true)}
                disabled={isPending}
                className="text-xs font-medium uppercase tracking-[0.15em] border border-charcoal/20 text-warm-grey px-3 py-1.5 transition-colors duration-300 disabled:opacity-40 hover:border-charcoal hover:text-charcoal"
              >
                Hide
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full mt-2">
                <input
                  type="text"
                  value={hideReason}
                  onChange={(e) => setHideReason(e.target.value)}
                  placeholder="Reason for hiding..."
                  className="flex-1 text-xs border border-charcoal/20 bg-alabaster px-3 py-1.5 text-charcoal placeholder:text-warm-grey focus:outline-none focus:border-charcoal"
                />
                <button
                  onClick={handleHideSubmit}
                  disabled={isPending}
                  className="text-xs font-medium uppercase tracking-[0.15em] border border-charcoal/50 text-charcoal px-3 py-1.5 transition-colors duration-300 disabled:opacity-40 hover:bg-charcoal hover:text-alabaster"
                >
                  Confirm
                </button>
                <button
                  onClick={() => { setShowHideInput(false); setHideReason(""); setError(null); }}
                  className="text-xs text-warm-grey px-2 py-1.5 hover:text-charcoal"
                >
                  Cancel
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Moderation log component
// ---------------------------------------------------------------------------

export function ModerationLog({ events }: { events: ModerationEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-warm-grey">No moderation actions recorded yet.</p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {events.map((event) => (
        <li key={event.id} className="flex items-start gap-4 text-sm">
          <time className="text-xs text-warm-grey shrink-0 pt-0.5">
            {new Date(event.created_at).toLocaleDateString("en-IN", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </time>
          <div>
            <span className="font-medium text-charcoal">{event.actor_name ?? "Unknown"}</span>
            <span className="text-warm-grey"> — {event.action}</span>
            {event.reason && (
              <span className="text-warm-grey"> · {event.reason}</span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

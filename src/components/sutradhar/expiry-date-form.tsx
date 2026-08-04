"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateTopicEndDate } from "@/lib/actions/topics";

interface ExpiryDateFormProps {
  topicId: string;
  initialEndDate: string | null;
}

export function ExpiryDateForm({ topicId, initialEndDate }: ExpiryDateFormProps) {
  const router = useRouter();
  const [value, setValue] = useState(() => {
    if (!initialEndDate) return "";
    const d = new Date(initialEndDate);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    setSuccess(null);
    if (!value) {
      setError("Choose an expiry date.");
      return;
    }

    startTransition(async () => {
      const iso = new Date(`${value}T23:59:59.000Z`).toISOString();
      const result = await updateTopicEndDate(topicId, iso);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSuccess("Expiry date saved.");
      router.refresh();
    });
  }

  return (
    <div className="border border-charcoal/10 p-4">
      <label className="block text-xs font-medium uppercase tracking-[0.15em] text-warm-grey mb-2">
        Topic expiry
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <input
          type="date"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="border border-charcoal/20 bg-alabaster px-3 py-2 text-sm text-charcoal"
          disabled={isPending}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="text-xs font-medium uppercase tracking-[0.15em] border border-teal text-teal px-4 py-2 transition-colors duration-300 hover:bg-teal hover:text-alabaster disabled:opacity-40"
        >
          Save expiry
        </button>
      </div>
      <p className="text-xs text-warm-grey mt-2 max-w-[50ch]">
        After this date the topic becomes private to you for closing narrative and documentation,
        then returns to the public archive when you publish.
      </p>
      {error && <p className="text-xs text-red-700 mt-2">{error}</p>}
      {success && <p className="text-xs text-teal mt-2">{success}</p>}
    </div>
  );
}

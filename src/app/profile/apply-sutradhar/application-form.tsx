"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SutradharApplicationForm() {
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [motivation, setMotivation] = useState("");
  const [expertise, setExpertise] = useState("");

  function handleSubmit() {
    if (!motivation.trim()) {
      setError("Please describe your motivation.");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be logged in.");
        return;
      }

      const { error: dbError } = await supabase
        .from("sutradhar_applications")
        .insert({
          user_id: user.id,
          motivation,
          expertise_note: expertise || null,
          status: "pending",
        });

      if (dbError) setError(dbError.message);
      else setSubmitted(true);
    });
  }

  if (submitted) {
    return (
      <div className="mt-8 border-t border-charcoal/10 pt-6">
        <p className="text-sm text-teal">
          Your application has been submitted. We will review it shortly.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 border-t border-charcoal/10 pt-6 space-y-6">
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Why do you want to be a Sutradhar?
        </label>
        <textarea
          value={motivation}
          onChange={(e) => setMotivation(e.target.value)}
          rows={4}
          placeholder="Describe your motivation for curating structured dialogue..."
          className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Areas of expertise (optional)
        </label>
        <textarea
          value={expertise}
          onChange={(e) => setExpertise(e.target.value)}
          rows={3}
          placeholder="What domains or topics are you qualified to curate?"
          className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
        />
      </div>

      <button
        onClick={handleSubmit}
        disabled={isPending}
        className="h-12 cursor-pointer bg-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-500 hover:bg-teal disabled:opacity-50"
      >
        {isPending ? "Submitting..." : "Submit Application"}
      </button>
    </div>
  );
}

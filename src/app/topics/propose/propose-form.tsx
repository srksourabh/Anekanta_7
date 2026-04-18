"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { submitTopicProposal } from "@/lib/actions/topics";

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success" }
  | { status: "error"; message: string };

export function ProposeForm() {
  const [wantsToBeSutradhar, setWantsToBeSutradhar] = useState(false);
  const [formState, setFormState] = useState<FormState>({ status: "idle" });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormState({ status: "submitting" });

    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("wants_to_be_sutradhar", wantsToBeSutradhar ? "true" : "false");

    const result = await submitTopicProposal(formData);

    if (result.error) {
      setFormState({ status: "error", message: result.error });
      return;
    }

    setFormState({ status: "success" });
  }

  if (formState.status === "success") {
    return (
      <div className="border-t border-teal pt-8">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal block mb-3">
          Proposal Received
        </span>
        <p className="text-charcoal text-base leading-relaxed">
          Your topic proposal has been submitted. The Anekanta team will review it
          and reach out if it is selected for a dialogue.
        </p>
      </div>
    );
  }

  const isSubmitting = formState.status === "submitting";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-10">
      <Input
        id="title"
        name="title"
        label="Topic Title"
        placeholder="A concise name for the dialogue"
        required
        disabled={isSubmitting}
      />

      <Textarea
        id="central_question"
        name="central_question"
        label="Central Question"
        placeholder="What is the core question this dialogue should explore?"
        rows={3}
        required
        disabled={isSubmitting}
      />

      <Textarea
        id="rationale"
        name="rationale"
        label="Rationale"
        placeholder="Why is this question important now? What makes it suitable for multi-lens dialogue?"
        rows={5}
        required
        disabled={isSubmitting}
      />

      <Input
        id="category"
        name="category"
        label="Category (optional)"
        placeholder="e.g. Politics, Science, Culture"
        disabled={isSubmitting}
      />

      {/* Sutradhar checkbox */}
      <div>
        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            checked={wantsToBeSutradhar}
            onChange={(e) => setWantsToBeSutradhar(e.target.checked)}
            disabled={isSubmitting}
            className="mt-1 w-4 h-4 border border-warm-grey bg-transparent accent-teal cursor-pointer"
          />
          <span className="text-sm text-charcoal leading-relaxed">
            I would like to be the Sutradhar (curator) for this topic
          </span>
        </label>
      </div>

      {wantsToBeSutradhar && (
        <Textarea
          id="sutradhar_motivation"
          name="sutradhar_motivation"
          label="Why do you want to be the Sutradhar?"
          placeholder="Describe your motivation and what you bring to curating this dialogue"
          rows={4}
          disabled={isSubmitting}
        />
      )}

      {formState.status === "error" && (
        <p className="text-sm text-red-700">{formState.message}</p>
      )}

      <div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting…" : "Submit Proposal"}
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  lookupProfileByEmail,
  submitTopicProposal,
} from "@/lib/actions/topics";

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success" }
  | { status: "error"; message: string };

type SutradharMode = "none" | "self" | "other";

export function ProposeForm() {
  const [sutradharMode, setSutradharMode] = useState<SutradharMode>("none");
  const [suggestedEmail, setSuggestedEmail] = useState("");
  const [suggestedName, setSuggestedName] = useState<string | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [formState, setFormState] = useState<FormState>({ status: "idle" });

  async function resolveSuggestedEmail() {
    setLookupError("");
    setSuggestedName(null);
    if (!suggestedEmail.trim()) return;
    const result = await lookupProfileByEmail(suggestedEmail);
    if (result.error || !result.data) {
      setLookupError(result.error ?? "Member not found.");
      return;
    }
    setSuggestedName(result.data.name);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormState({ status: "submitting" });

    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("sutradhar_mode", sutradharMode);
    if (sutradharMode === "other") {
      formData.set("suggested_sutradhar_email", suggestedEmail);
    }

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
          Your topic suggestion has been sent to all admins. One of them will
          assign a Sutradhar and approve it if selected for a dialogue.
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
        id="description"
        name="description"
        label="Topic Description"
        placeholder="Describe the topic: context, stakes, and what the dialogue will explore."
        rows={5}
        required
        disabled={isSubmitting}
      />

      <Textarea
        id="topic_synthesis"
        name="topic_synthesis"
        label="Topic Synthesis"
        placeholder="A few lines that orient readers before they choose a lens in the Anekanta framework."
        rows={3}
        required
        disabled={isSubmitting}
      />

      <Textarea
        id="rationale"
        name="rationale"
        label="Why now (optional)"
        placeholder="Why is this question important to open now?"
        rows={3}
        disabled={isSubmitting}
      />

      <Input
        id="category"
        name="category"
        label="Category (optional)"
        placeholder="e.g. Politics, Science, Culture"
        disabled={isSubmitting}
      />

      <div className="border-t border-charcoal/10 pt-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4">
          Suggest a Sutradhar (optional)
        </p>
        <div className="flex flex-col gap-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="radio"
              name="sutradhar_choice"
              checked={sutradharMode === "none"}
              onChange={() => setSutradharMode("none")}
              disabled={isSubmitting}
              className="mt-1 accent-teal"
            />
            <span className="text-sm text-charcoal">
              No suggestion — let admins assign a Sutradhar
            </span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="radio"
              name="sutradhar_choice"
              checked={sutradharMode === "self"}
              onChange={() => setSutradharMode("self")}
              disabled={isSubmitting}
              className="mt-1 accent-teal"
            />
            <span className="text-sm text-charcoal">
              I would like to be the Sutradhar for this topic
            </span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="radio"
              name="sutradhar_choice"
              checked={sutradharMode === "other"}
              onChange={() => setSutradharMode("other")}
              disabled={isSubmitting}
              className="mt-1 accent-teal"
            />
            <span className="text-sm text-charcoal">
              Suggest someone else as Sutradhar
            </span>
          </label>
        </div>
      </div>

      {sutradharMode === "self" && (
        <Textarea
          id="sutradhar_motivation"
          name="sutradhar_motivation"
          label="Why do you want to be the Sutradhar?"
          placeholder="Describe your motivation and what you bring to curating this dialogue"
          rows={4}
          disabled={isSubmitting}
        />
      )}

      {sutradharMode === "other" && (
        <div>
          <Input
            id="suggested_sutradhar_email"
            name="suggested_sutradhar_email"
            label="Suggested Sutradhar email"
            type="email"
            placeholder="member@example.com"
            value={suggestedEmail}
            onChange={(e) => {
              setSuggestedEmail(e.target.value);
              setSuggestedName(null);
              setLookupError("");
            }}
            onBlur={() => {
              void resolveSuggestedEmail();
            }}
            required
            disabled={isSubmitting}
          />
          {suggestedName && (
            <p className="mt-2 text-xs text-teal">Found: {suggestedName}</p>
          )}
          {lookupError && (
            <p className="mt-2 text-xs text-red-700">{lookupError}</p>
          )}
        </div>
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

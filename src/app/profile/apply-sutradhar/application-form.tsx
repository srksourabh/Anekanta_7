"use client";

import { useState, useTransition } from "react";
import { submitSutradharApplication } from "@/lib/actions/sutradhar-applications";

export default function SutradharApplicationForm() {
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await submitSutradharApplication(formData);
      if (result.error) setError(result.error);
      else setSubmitted(true);
    });
  }

  if (submitted) {
    return (
      <div className="mt-8 border-t border-charcoal/10 pt-6">
        <p className="text-sm text-teal">
          Your application has been submitted. Admins have been notified and will
          review your suggested topic shortly.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 border-t border-charcoal/10 pt-6 space-y-6"
    >
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div>
        <label
          htmlFor="motivation"
          className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
        >
          Why do you want to be a Sutradhar?
        </label>
        <textarea
          id="motivation"
          name="motivation"
          rows={4}
          required
          placeholder="Describe your motivation for curating structured dialogue..."
          className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="subject_area"
          className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
        >
          Subject area you want to curate
        </label>
        <textarea
          id="subject_area"
          name="subject_area"
          rows={2}
          required
          placeholder="e.g. climate policy, urban culture, AI ethics…"
          className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="expertise_note"
          className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
        >
          Areas of expertise (optional)
        </label>
        <textarea
          id="expertise_note"
          name="expertise_note"
          rows={3}
          placeholder="What domains or topics are you qualified to curate?"
          className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
        />
      </div>

      <div className="border-t border-charcoal/10 pt-6">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4">
          Suggest a topic you want to lead
        </p>

        <div className="space-y-6">
          <div>
            <label
              htmlFor="suggested_topic_title"
              className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
            >
              Suggested topic title
            </label>
            <input
              id="suggested_topic_title"
              name="suggested_topic_title"
              type="text"
              required
              placeholder="A concise name for the dialogue"
              className="mt-1 block w-full border-b border-charcoal/20 bg-transparent py-2 text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="suggested_central_question"
              className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
            >
              Central question
            </label>
            <textarea
              id="suggested_central_question"
              name="suggested_central_question"
              rows={3}
              required
              placeholder="What core question should this dialogue explore?"
              className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="suggested_description"
              className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
            >
              Topic description
            </label>
            <textarea
              id="suggested_description"
              name="suggested_description"
              rows={4}
              required
              placeholder="Describe the topic: context, stakes, and what the dialogue will explore."
              className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="suggested_topic_synthesis"
              className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
            >
              Topic synthesis
            </label>
            <textarea
              id="suggested_topic_synthesis"
              name="suggested_topic_synthesis"
              rows={3}
              required
              placeholder="A few lines that orient readers before they choose a lens."
              className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="suggested_rationale"
              className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
            >
              Why you for this topic (optional)
            </label>
            <textarea
              id="suggested_rationale"
              name="suggested_rationale"
              rows={3}
              placeholder="Why are you suited to curate this dialogue?"
              className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm placeholder:text-warm-grey placeholder:italic focus:border-teal focus:outline-none"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="h-12 cursor-pointer bg-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-500 hover:bg-teal disabled:opacity-50"
      >
        {isPending ? "Submitting..." : "Submit Application"}
      </button>
    </form>
  );
}

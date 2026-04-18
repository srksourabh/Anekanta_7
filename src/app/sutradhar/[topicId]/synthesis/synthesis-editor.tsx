"use client";

import { useState, useRef, useCallback, useTransition } from "react";
import { saveSynthesis, publishSynthesis } from "@/lib/actions/synthesis";

const TEMPLATE_PLACEHOLDER = `1. Framing — What was the inquiry and why it mattered

2. The Landscape — Overview of how contributors distributed across lenses

3. Lens-by-Lens Reflections — Key insights from each occupied lens

4. Tensions and Resonances — Where viewpoints clashed or unexpectedly aligned

5. What Emerged — Patterns, surprises, or new questions

6. Closing Reflection — Sutradhar's editorial perspective`;

type SaveState = "idle" | "saving" | "saved" | "error";

interface SynthesisEditorProps {
  topicId: string;
  initialContent: string;
  canPublish: boolean;
  isPublished: boolean;
}

export function SynthesisEditor({
  topicId,
  initialContent,
  canPublish,
  isPublished,
}: SynthesisEditorProps) {
  const [content, setContent] = useState(initialContent);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doSave = useCallback(
    (text: string) => {
      setSaveState("saving");
      setErrorMessage(null);

      const fd = new FormData();
      fd.set("topic_id", topicId);
      fd.set("content", text);
      fd.set("is_published", "false");

      startTransition(async () => {
        const result = await saveSynthesis(fd);
        if (result.error) {
          setSaveState("error");
          setErrorMessage(result.error);
        } else {
          setSaveState("saved");
        }
      });
    },
    [topicId]
  );

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const text = e.target.value;
    setContent(text);
    setSaveState("idle");

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSave(text);
    }, 3000);
  }

  function handleBlur() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (content !== initialContent) {
      doSave(content);
    }
  }

  function handleSaveDraft() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    doSave(content);
  }

  function handlePublish() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await publishSynthesis(topicId);
      if (result.error) {
        setErrorMessage(result.error);
      } else {
        setSaveState("saved");
      }
    });
  }

  const saveLabel: Record<SaveState, string> = {
    idle: "",
    saving: "Saving...",
    saved: "Saved",
    error: "Save failed",
  };

  return (
    <div>
      {/* Auto-save indicator */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-warm-grey">
          {isPublished ? (
            <span className="text-teal font-medium uppercase tracking-[0.15em]">Published</span>
          ) : (
            "Draft"
          )}
        </span>
        {saveState !== "idle" && (
          <span
            className={`text-xs ${
              saveState === "error" ? "text-red-600" : "text-warm-grey"
            }`}
          >
            {saveLabel[saveState]}
          </span>
        )}
      </div>

      {/* Editor */}
      <textarea
        value={content}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={TEMPLATE_PLACEHOLDER}
        rows={24}
        className="w-full text-sm text-charcoal leading-relaxed resize-y border border-charcoal/15 p-6 focus:outline-none focus:border-charcoal placeholder:text-warm-grey/60"
        style={{ backgroundColor: "rgba(235, 229, 222, 0.30)" }}
      />

      {errorMessage && (
        <p className="text-xs text-red-600 mt-2">{errorMessage}</p>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-3 mt-5">
        <button
          onClick={handleSaveDraft}
          disabled={isPending}
          className="text-xs font-medium uppercase tracking-[0.15em] border border-charcoal/30 text-charcoal px-5 py-2.5 transition-colors duration-300 disabled:opacity-40 hover:border-charcoal"
        >
          Save Draft
        </button>

        {canPublish && !isPublished && (
          <button
            onClick={handlePublish}
            disabled={isPending || !content.trim()}
            className="text-xs font-medium uppercase tracking-[0.15em] bg-teal text-alabaster px-5 py-2.5 transition-colors duration-300 disabled:opacity-40 hover:bg-charcoal"
          >
            Publish
          </button>
        )}

        {!canPublish && (
          <p className="text-xs text-warm-grey">
            You can publish once the topic reaches Mature or Archived status.
          </p>
        )}
      </div>
    </div>
  );
}

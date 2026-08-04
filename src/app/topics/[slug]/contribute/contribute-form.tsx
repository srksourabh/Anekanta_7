"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { submitStatement, editStatement } from "@/lib/actions/statements";
import { translateText } from "@/lib/actions/translation";
import type { LensType } from "@/lib/types/lenses";
import type { Statement } from "@/lib/actions/statements";
import { getLensName, getLensDescription, getLensPrompt } from "@/lib/types/lenses";

type Language = "en" | "bn";

interface ContributeFormProps {
  topicId: string;
  topicSlug: string;
  lenses: LensType[];
  existingStatements: Statement[];
}

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string };

export function ContributeForm({
  topicId,
  topicSlug,
  lenses,
  existingStatements,
}: ContributeFormProps) {
  const router = useRouter();

  const statementsByLens = useMemo(() => {
    const map = new Map<number, Statement>();
    for (const stmt of existingStatements) {
      map.set(stmt.lens_type_id, stmt);
    }
    return map;
  }, [existingStatements]);

  const [selectedLensId, setSelectedLensId] = useState<number | null>(() => {
    const firstOpen = lenses.find((l) => !statementsByLens.has(l.id));
    return firstOpen?.id ?? lenses[0]?.id ?? null;
  });

  const editingStatement =
    selectedLensId !== null ? statementsByLens.get(selectedLensId) ?? null : null;

  const [statementText, setStatementText] = useState(
    editingStatement?.short_text ?? ""
  );
  const [language, setLanguage] = useState<Language>(
    (editingStatement?.source_language as Language) ?? "en"
  );
  const [formState, setFormState] = useState<FormState>({ status: "idle" });

  const isEditing = editingStatement !== null;
  const isSubmitting = formState.status === "submitting";
  const selectedLens = lenses.find((l) => l.id === selectedLensId) ?? null;
  const charCount = statementText.length;
  const charLimit = 500;

  function selectLens(lensId: number) {
    setSelectedLensId(lensId);
    const existing = statementsByLens.get(lensId);
    setStatementText(existing?.short_text ?? "");
    setLanguage((existing?.source_language as Language) ?? "en");
    setFormState({ status: "idle" });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedLensId) {
      setFormState({ status: "error", message: "Please choose a lens before submitting." });
      return;
    }

    if (!statementText.trim()) {
      setFormState({ status: "error", message: "Statement text cannot be empty." });
      return;
    }

    setFormState({ status: "submitting" });

    let result: { data: { id: string } | null; error: string | null };

    if (isEditing && editingStatement) {
      const fd = new FormData();
      fd.set("statement_id", editingStatement.id);
      fd.set("short_text", statementText.trim());
      result = await editStatement(fd);
    } else {
      const fd = new FormData();
      fd.set("topic_id", topicId);
      fd.set("lens_type_id", String(selectedLensId));
      fd.set("short_text", statementText.trim());
      fd.set("source_language", language);
      result = await submitStatement(fd);
    }

    if (result.error) {
      setFormState({ status: "error", message: result.error });
      return;
    }

    const targetLanguage: Language = language === "en" ? "bn" : "en";
    await translateText(statementText.trim(), language, targetLanguage);

    router.push(`/topics/${topicSlug}`);
  }

  return (
    <div>
      {existingStatements.length > 0 && (
        <div className="border-l-2 border-teal pl-4 mb-10">
          <p className="text-sm text-teal font-medium mb-2">
            You have {existingStatements.length} contribution
            {existingStatements.length === 1 ? "" : "s"} on this topic across{" "}
            {existingStatements.length === 1 ? "one lens" : "multiple lenses"}.
          </p>
          <p className="text-sm text-warm-grey">
            Choose another lens below to add a new perspective, or select a lens you
            already used to update your short note.
          </p>
        </div>
      )}

      <section className="mb-12">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
          Choose a Lens
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {lenses.map((lens) => {
            const isSelected = selectedLensId === lens.id;
            const hasStatement = statementsByLens.has(lens.id);
            return (
              <button
                key={lens.id}
                type="button"
                onClick={() => selectLens(lens.id)}
                className={[
                  "text-left p-5 border transition-colors duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2",
                  isSelected
                    ? "border-teal bg-teal-light"
                    : "border-charcoal/15 hover:border-charcoal/40 bg-transparent",
                ].join(" ")}
              >
                <span
                  className={[
                    "text-xs font-medium uppercase tracking-[0.2em] block mb-2",
                    isSelected ? "text-teal" : "text-warm-grey",
                  ].join(" ")}
                >
                  {getLensName(lens, "en")}
                  {hasStatement ? " · contributed" : ""}
                </span>
                <p className="text-sm text-charcoal leading-relaxed mb-3">
                  {getLensDescription(lens, "en")}
                </p>
                <p className="text-xs text-warm-grey italic leading-relaxed">
                  {getLensPrompt(lens, "en")}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {selectedLensId !== null && (
        <form onSubmit={handleSubmit} className="max-w-[65ch]">
          {selectedLens && (
            <div className="mb-8">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-1">
                Lens
              </span>
              <p className="text-base text-charcoal font-medium">
                {getLensName(selectedLens, "en")}
              </p>
              <p className="text-sm text-warm-grey mt-1 italic">
                {getLensPrompt(selectedLens, "en")}
              </p>
            </div>
          )}

          {!isEditing && (
            <div className="mb-8">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
                Writing in
              </span>
              <div className="flex gap-4">
                {(["en", "bn"] as Language[]).map((lang) => (
                  <label key={lang} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="language"
                      value={lang}
                      checked={language === lang}
                      onChange={() => setLanguage(lang)}
                      disabled={isSubmitting}
                      className="w-4 h-4 border border-warm-grey bg-transparent accent-teal cursor-pointer"
                    />
                    <span className="text-sm text-charcoal">
                      {lang === "en" ? "English" : "Bengali"}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="mb-2">
            <Textarea
              id="short_text"
              name="short_text"
              label="Your Statement"
              placeholder="Write your perspective here…"
              rows={5}
              value={statementText}
              onChange={(e) => setStatementText(e.target.value)}
              maxLength={charLimit}
              required
              disabled={isSubmitting}
            />
          </div>

          <p
            className={[
              "text-xs mb-8 text-right",
              charCount > charLimit * 0.9 ? "text-teal" : "text-warm-grey",
            ].join(" ")}
          >
            {charCount} / {charLimit}
          </p>

          {formState.status === "error" && (
            <p className="text-sm text-red-700 mb-6">{formState.message}</p>
          )}

          <div className="flex flex-wrap gap-4">
            <Button type="submit" disabled={isSubmitting || charCount > charLimit}>
              {isSubmitting
                ? isEditing
                  ? "Saving…"
                  : "Submitting…"
                : isEditing
                  ? "Save Changes"
                  : "Submit Statement"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting || !selectedLensId || !statementText.trim()}
              onClick={() => {
                const params = new URLSearchParams();
                if (selectedLensId) params.set("lens", String(selectedLensId));
                if (statementText.trim()) {
                  params.set("note", encodeURIComponent(statementText.trim()));
                }
                params.set("lang", language);
                if (editingStatement?.id) {
                  params.set("statement", editingStatement.id);
                }
                router.push(`/topics/${topicSlug}/write?${params.toString()}`);
              }}
            >
              Write in Detail
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => router.push(`/topics/${topicSlug}`)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

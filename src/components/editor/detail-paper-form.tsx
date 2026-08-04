"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { saveDetailPaper } from "@/lib/actions/writings";
import { translateText } from "@/lib/actions/translation";
import type { LensType } from "@/lib/types/lenses";
import { getLensName, getLensPrompt } from "@/lib/types/lenses";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

type Language = "en" | "bn";

interface DetailPaperFormProps {
  topicId: string;
  topicSlug: string;
  topicTitle: string;
  lenses: LensType[];
  initialLensId?: number | null;
  initialShortNote?: string;
  initialLanguage?: Language;
  initialWritingId?: string | null;
  initialStatementId?: string | null;
  initialTitle?: string;
  initialBody?: string;
  initialTranslatedBody?: string;
}

type FormState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "translating" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

function isEmptyHtml(html: string): boolean {
  const text = html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  return text.length === 0;
}

export function DetailPaperForm({
  topicId,
  topicSlug,
  topicTitle,
  lenses,
  initialLensId = null,
  initialShortNote = "",
  initialLanguage = "en",
  initialWritingId = null,
  initialStatementId = null,
  initialTitle = "",
  initialBody = "",
  initialTranslatedBody = "",
}: DetailPaperFormProps) {
  const router = useRouter();
  const { locale } = usePreferences();

  const [selectedLensId, setSelectedLensId] = useState<number | null>(initialLensId);
  const [shortNote, setShortNote] = useState(initialShortNote);
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [title, setTitle] = useState(initialTitle);
  const [sourceBody, setSourceBody] = useState(initialBody || "<p></p>");
  const [translatedBody, setTranslatedBody] = useState(initialTranslatedBody || "");
  const [isAutoTranslated, setIsAutoTranslated] = useState(Boolean(initialTranslatedBody));
  const [writingId, setWritingId] = useState<string | null>(initialWritingId);
  const [statementId, setStatementId] = useState<string | null>(initialStatementId);
  const [formState, setFormState] = useState<FormState>({ status: "idle" });

  const selectedLens = lenses.find((l) => l.id === selectedLensId) ?? null;
  const charCount = shortNote.length;
  const charLimit = 500;
  const targetLanguage: Language = language === "en" ? "bn" : "en";
  const busy = formState.status === "saving" || formState.status === "translating";

  const sourceLabel = language === "en" ? t(locale, "detailPaper.sourceEn") : t(locale, "detailPaper.sourceBn");
  const translationLabel =
    targetLanguage === "bn"
      ? t(locale, "detailPaper.translationBn")
      : t(locale, "detailPaper.translationEn");

  const translateButtonLabel = useMemo(
    () =>
      targetLanguage === "bn"
        ? t(locale, "detailPaper.translateToBn")
        : t(locale, "detailPaper.translateToEn"),
    [locale, targetLanguage]
  );

  async function handleTranslate() {
    if (isEmptyHtml(sourceBody)) {
      setFormState({
        status: "error",
        message: t(locale, "detailPaper.emptyBody"),
      });
      return;
    }

    setFormState({ status: "translating" });
    const result = await translateText(sourceBody, language, targetLanguage);

    if (result.error) {
      setFormState({ status: "error", message: result.error });
      return;
    }

    setTranslatedBody(result.translated);
    setIsAutoTranslated(true);
    setFormState({
      status: "success",
      message: t(locale, "detailPaper.translateSuccess"),
    });
  }

  async function handleSave(publish: boolean) {
    if (!selectedLensId) {
      setFormState({
        status: "error",
        message: t(locale, "detailPaper.chooseLensError"),
      });
      return;
    }

    if (!shortNote.trim()) {
      setFormState({
        status: "error",
        message: t(locale, "detailPaper.emptyNote"),
      });
      return;
    }

    if (!title.trim()) {
      setFormState({
        status: "error",
        message: t(locale, "detailPaper.emptyTitle"),
      });
      return;
    }

    if (isEmptyHtml(sourceBody)) {
      setFormState({
        status: "error",
        message: t(locale, "detailPaper.emptyBody"),
      });
      return;
    }

    setFormState({ status: "saving" });

    const result = await saveDetailPaper({
      topic_id: topicId,
      lens_type_id: selectedLensId,
      short_text: shortNote.trim(),
      source_language: language,
      title: title.trim(),
      body_text: sourceBody,
      translated_body_text: translatedBody.trim() || null,
      is_auto_translated: isAutoTranslated && Boolean(translatedBody.trim()),
      allow_publish: publish,
      allow_translate: true,
      writing_id: writingId,
      statement_id: statementId,
    });

    if (result.error || !result.data) {
      setFormState({
        status: "error",
        message: result.error ?? t(locale, "detailPaper.saveFailed"),
      });
      return;
    }

    setWritingId(result.data.writing_id);
    setStatementId(result.data.statement_id);
    setFormState({
      status: "success",
      message: publish
        ? t(locale, "detailPaper.publishSuccess")
        : t(locale, "detailPaper.draftSuccess"),
    });

    if (publish) {
      router.push(`/topics/${topicSlug}`);
      router.refresh();
    }
  }

  return (
    <div>
      <header className="mb-10 border-b border-charcoal/15 pb-8">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
          {t(locale, "detailPaper.label")}
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal max-w-[65ch]">
          {topicTitle}
        </h1>
      </header>

      {/* Lens picker */}
      <section className="mb-10">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-4">
          {t(locale, "detailPaper.chooseLens")}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {lenses.map((lens) => {
            const isSelected = selectedLensId === lens.id;
            return (
              <button
                key={lens.id}
                type="button"
                disabled={busy}
                onClick={() => setSelectedLensId(lens.id)}
                className={[
                  "text-left p-4 border transition-colors duration-200 cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2",
                  isSelected
                    ? "border-teal bg-teal-light"
                    : "border-charcoal/15 hover:border-charcoal/40",
                ].join(" ")}
              >
                <span
                  className={[
                    "text-xs font-medium uppercase tracking-[0.15em] block",
                    isSelected ? "text-teal" : "text-warm-grey",
                  ].join(" ")}
                >
                  {getLensName(lens, locale)}
                </span>
              </button>
            );
          })}
        </div>
        {selectedLens && (
          <p className="text-sm text-warm-grey italic mt-4 max-w-[65ch]">
            {getLensPrompt(selectedLens, locale)}
          </p>
        )}
      </section>

      {/* Short note */}
      <section className="mb-10 max-w-[65ch]">
        <Textarea
          id="short_note"
          name="short_note"
          label={t(locale, "detailPaper.shortNote")}
          placeholder={t(locale, "detailPaper.shortNotePlaceholder")}
          rows={4}
          value={shortNote}
          onChange={(e) => setShortNote(e.target.value)}
          maxLength={charLimit}
          disabled={busy}
        />
        <p
          className={[
            "text-xs mt-2 text-right",
            charCount > charLimit * 0.9 ? "text-teal" : "text-warm-grey",
          ].join(" ")}
        >
          {charCount} / {charLimit}
        </p>
      </section>

      {/* Language */}
      <section className="mb-8">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
          {t(locale, "detailPaper.writingIn")}
        </span>
        <div className="flex gap-4">
          {(["en", "bn"] as Language[]).map((lang) => (
            <label key={lang} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="paper_language"
                value={lang}
                checked={language === lang}
                onChange={() => {
                  setLanguage(lang);
                  // Switching source language clears translation so panes stay consistent
                  setTranslatedBody("");
                  setIsAutoTranslated(false);
                }}
                disabled={busy}
                className="w-4 h-4 border border-warm-grey bg-transparent accent-teal cursor-pointer"
              />
              <span className="text-sm text-charcoal">
                {lang === "en" ? t(locale, "detailPaper.english") : t(locale, "detailPaper.bengali")}
              </span>
            </label>
          ))}
        </div>
      </section>

      {/* Title */}
      <section className="mb-8 max-w-[65ch]">
        <label
          htmlFor="paper_title"
          className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3"
        >
          {t(locale, "detailPaper.paperTitle")}
        </label>
        <input
          id="paper_title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={busy}
          placeholder={t(locale, "detailPaper.paperTitlePlaceholder")}
          className="w-full h-12 px-4 border border-charcoal/20 bg-transparent text-charcoal text-base focus:outline-none focus:border-teal"
        />
      </section>

      {/* Dual-pane editor: stacked on mobile, side-by-side on lg+ */}
      <section className="mb-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
                {sourceLabel}
              </span>
            </div>
            <RichTextEditor
              content={sourceBody}
              onChange={setSourceBody}
              placeholder={t(locale, "detailPaper.bodyPlaceholder")}
              aria-label={sourceLabel}
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
                {translationLabel}
              </span>
              <Button
                type="button"
                variant="secondary"
                className="h-9 px-4 text-[10px]"
                disabled={busy}
                onClick={handleTranslate}
              >
                {formState.status === "translating"
                  ? t(locale, "detailPaper.translating")
                  : translateButtonLabel}
              </Button>
            </div>
            <RichTextEditor
              content={translatedBody || "<p></p>"}
              onChange={(html) => {
                setTranslatedBody(html);
                setIsAutoTranslated(false);
              }}
              placeholder={t(locale, "detailPaper.translationPlaceholder")}
              aria-label={translationLabel}
            />
            <p className="text-xs text-warm-grey mt-2">
              {t(locale, "detailPaper.translationHint")}
            </p>
          </div>
        </div>
      </section>

      {formState.status === "error" && (
        <p className="text-sm text-red-700 mb-6">{formState.message}</p>
      )}
      {formState.status === "success" && (
        <p className="text-sm text-teal mb-6">{formState.message}</p>
      )}

      <div className="flex flex-wrap gap-4">
        <Button type="button" disabled={busy} onClick={() => handleSave(false)}>
          {formState.status === "saving"
            ? t(locale, "detailPaper.saving")
            : t(locale, "detailPaper.saveDraft")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => handleSave(true)}
        >
          {t(locale, "detailPaper.publish")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => router.push(`/topics/${topicSlug}`)}
        >
          {t(locale, "detailPaper.cancel")}
        </Button>
      </div>
    </div>
  );
}

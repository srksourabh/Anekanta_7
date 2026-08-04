"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { saveDetailPaper, uploadWritingAsset } from "@/lib/actions/writings";
import { translateText } from "@/lib/actions/translation";
import type { LensType } from "@/lib/types/lenses";
import { getLensName, getLensPrompt } from "@/lib/types/lenses";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";
import {
  DETAIL_PAPER_SECTION_KEYS,
  SECTION_LABELS,
  composeSectionsHtml,
  emptySections,
  hasSectionContent,
  type DetailPaperSections,
} from "@/lib/writings/detail-paper-sections";

type Language = "en" | "bn";

interface DetailPaperFormProps {
  topicId: string;
  topicSlug: string;
  topicTitle: string;
  lenses: LensType[];
  initialLensId?: number | null;
  initialShortNote?: string;
  hideShortNote?: boolean;
  initialLanguage?: Language;
  initialWritingId?: string | null;
  initialStatementId?: string | null;
  initialTitle?: string;
  initialSections?: DetailPaperSections;
  initialTranslatedBody?: string;
  initialFileUrl?: string | null;
  initialContentFormat?: string | null;
}

type FormState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "translating" }
  | { status: "uploading" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

export function DetailPaperForm({
  topicId,
  topicSlug,
  topicTitle,
  lenses,
  initialLensId = null,
  initialShortNote = "",
  hideShortNote = false,
  initialLanguage = "en",
  initialWritingId = null,
  initialStatementId = null,
  initialTitle = "",
  initialSections,
  initialTranslatedBody = "",
  initialFileUrl = null,
  initialContentFormat = null,
}: DetailPaperFormProps) {
  const router = useRouter();
  const { locale } = usePreferences();

  const [selectedLensId, setSelectedLensId] = useState<number | null>(initialLensId);
  const [shortNote] = useState(initialShortNote.trim());
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [title, setTitle] = useState(initialTitle);
  const [sections, setSections] = useState<DetailPaperSections>(
    initialSections ?? emptySections()
  );
  const [translatedBody, setTranslatedBody] = useState(initialTranslatedBody || "");
  const [isAutoTranslated, setIsAutoTranslated] = useState(Boolean(initialTranslatedBody));
  const [fileUrl, setFileUrl] = useState<string | null>(initialFileUrl);
  const [contentFormat, setContentFormat] = useState<string | null>(initialContentFormat);
  const [writingId, setWritingId] = useState<string | null>(initialWritingId);
  const [statementId, setStatementId] = useState<string | null>(initialStatementId);
  const [formState, setFormState] = useState<FormState>({ status: "idle" });

  const selectedLens = lenses.find((l) => l.id === selectedLensId) ?? null;
  const targetLanguage: Language = language === "en" ? "bn" : "en";
  const busy =
    formState.status === "saving" ||
    formState.status === "translating" ||
    formState.status === "uploading";

  const composedSource = useMemo(() => composeSectionsHtml(sections), [sections]);

  const translateButtonLabel = useMemo(
    () =>
      targetLanguage === "bn"
        ? t(locale, "detailPaper.translateToBn")
        : t(locale, "detailPaper.translateToEn"),
    [locale, targetLanguage]
  );

  function updateSection(key: keyof DetailPaperSections, html: string) {
    setSections((prev) => ({ ...prev, [key]: html }));
  }

  async function handleTranslate() {
    if (!hasSectionContent(sections)) {
      setFormState({ status: "error", message: t(locale, "detailPaper.emptyBody") });
      return;
    }

    setFormState({ status: "translating" });
    const result = await translateText(composedSource, language, targetLanguage);

    if (result.error) {
      setFormState({ status: "error", message: result.error });
      return;
    }

    setTranslatedBody(result.translated);
    setIsAutoTranslated(true);
    setFormState({ status: "success", message: t(locale, "detailPaper.translateSuccess") });
  }

  async function handleDocumentUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormState({ status: "uploading" });
    const fd = new FormData();
    fd.set("file", file);
    const result = await uploadWritingAsset(fd);

    if (result.error || !result.data) {
      setFormState({ status: "error", message: result.error ?? "Upload failed." });
      return;
    }

    const isPdf = file.type === "application/pdf";
    setFileUrl(result.data.url);
    setContentFormat(isPdf ? "pdf" : "docx");
    setFormState({ status: "success", message: "Document uploaded." });
    e.target.value = "";
  }

  async function handleSave(publish: boolean) {
    if (!selectedLensId) {
      setFormState({
        status: "error",
        message: t(locale, "detailPaper.chooseLensError"),
      });
      return;
    }

    if (!shortNote) {
      setFormState({ status: "error", message: t(locale, "detailPaper.emptyNote") });
      return;
    }

    if (!title.trim()) {
      setFormState({ status: "error", message: t(locale, "detailPaper.emptyTitle") });
      return;
    }

    if (!fileUrl && !hasSectionContent(sections)) {
      setFormState({ status: "error", message: t(locale, "detailPaper.emptyBody") });
      return;
    }

    setFormState({ status: "saving" });

    const result = await saveDetailPaper({
      topic_id: topicId,
      lens_type_id: selectedLensId,
      short_text: shortNote,
      source_language: language,
      title: title.trim(),
      body_text: composedSource,
      translated_body_text: translatedBody.trim() || null,
      is_auto_translated: isAutoTranslated && Boolean(translatedBody.trim()),
      allow_publish: publish,
      allow_translate: true,
      writing_id: writingId,
      statement_id: statementId,
      sections,
      content_format: (contentFormat as "pdf" | "docx" | "structured") ?? "structured",
      file_url: fileUrl,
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
      <Link
        href={`/topics/${topicSlug}/contribute`}
        className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey hover:text-teal transition-colors duration-200 block mb-8"
      >
        ← Back to contribute
      </Link>

      <header className="mb-10 border-b border-charcoal/15 pb-8">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
          {t(locale, "detailPaper.label")}
        </span>
        <h1 className="font-serif text-3xl font-normal text-charcoal max-w-[65ch]">
          {topicTitle}
        </h1>
        {selectedLens && (
          <p className="text-sm text-teal mt-3 uppercase tracking-[0.15em]">
            {getLensName(selectedLens, locale)}
          </p>
        )}
        {shortNote && (
          <blockquote className="mt-4 border-l-2 border-teal pl-4 text-sm text-charcoal italic max-w-[65ch]">
            {shortNote}
          </blockquote>
        )}
      </header>

      {!initialLensId && (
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
      )}

      {hideShortNote && !shortNote && (
        <p className="text-sm text-red-700 mb-8">
          Add a short note on the contribute page before writing in detail.
        </p>
      )}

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
                  setTranslatedBody("");
                  setIsAutoTranslated(false);
                }}
                disabled={busy}
                className="w-4 h-4 accent-teal cursor-pointer"
              />
              <span className="text-sm text-charcoal">
                {lang === "en" ? t(locale, "detailPaper.english") : t(locale, "detailPaper.bengali")}
              </span>
            </label>
          ))}
        </div>
      </section>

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

      <section className="mb-10">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
            Upload PDF or DOCX (optional)
          </label>
          <input
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            disabled={busy}
            onChange={handleDocumentUpload}
            className="text-sm text-charcoal"
          />
          {fileUrl && (
            <a href={fileUrl} target="_blank" rel="noopener" className="text-xs text-teal hover:underline">
              View uploaded file
            </a>
          )}
        </div>

        {!fileUrl &&
          DETAIL_PAPER_SECTION_KEYS.map((key) => (
            <div key={key} className="mb-8">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
                {SECTION_LABELS[key]}
              </span>
              <RichTextEditor
                content={sections[key] || "<p></p>"}
                onChange={(html) => updateSection(key, html)}
                placeholder={`${SECTION_LABELS[key]}…`}
                aria-label={SECTION_LABELS[key]}
              />
            </div>
          ))}
      </section>

      {!fileUrl && (
        <section className="mb-10">
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              {targetLanguage === "bn"
                ? t(locale, "detailPaper.translationBn")
                : t(locale, "detailPaper.translationEn")}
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
            aria-label="Translation"
          />
        </section>
      )}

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
        <Button type="button" variant="secondary" disabled={busy} onClick={() => handleSave(true)}>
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

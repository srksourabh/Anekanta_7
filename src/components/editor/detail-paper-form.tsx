"use client";

import { useMemo, useRef, useState } from "react";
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
  composeSectionsHtml,
  emptySections,
  getSectionLabel,
  hasSectionContent,
  type DetailPaperSectionKey,
  type DetailPaperSections,
} from "@/lib/writings/detail-paper-sections";

type Language = "en" | "bn";

interface DetailPaperFormProps {
  topicId: string;
  topicSlug: string;
  topicTitle: string;
  topicQuestion: string;
  lens: LensType | null;
  initialShortNote: string;
  initialLanguage: Language;
  initialWritingId?: string | null;
  initialStatementId: string;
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
  topicQuestion,
  lens,
  initialShortNote,
  initialLanguage,
  initialWritingId = null,
  initialStatementId,
  initialTitle = "",
  initialSections,
  initialTranslatedBody = "",
  initialFileUrl = null,
  initialContentFormat = null,
}: DetailPaperFormProps) {
  const router = useRouter();
  const { locale } = usePreferences();

  const selectedLensId = lens?.id ?? null;
  const shortNote = initialShortNote.trim();
  const [language] = useState<Language>(initialLanguage);
  const [title, setTitle] = useState(initialTitle);
  const [sections, setSections] = useState<DetailPaperSections>(
    initialSections ?? emptySections()
  );
  const [translatedBody, setTranslatedBody] = useState(initialTranslatedBody || "");
  const [isAutoTranslated, setIsAutoTranslated] = useState(Boolean(initialTranslatedBody));
  const [fileUrl, setFileUrl] = useState<string | null>(initialFileUrl);
  const [contentFormat, setContentFormat] = useState<string | null>(initialContentFormat);
  const [writingId, setWritingId] = useState<string | null>(initialWritingId);
  const [statementId] = useState<string>(initialStatementId);
  const [formState, setFormState] = useState<FormState>({ status: "idle" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const targetLanguage: Language = language === "en" ? "bn" : "en";
  const busy =
    formState.status === "saving" ||
    formState.status === "translating" ||
    formState.status === "uploading";

  const composedSource = useMemo(
    () => composeSectionsHtml(sections, language),
    [sections, language]
  );

  const translateButtonLabel = useMemo(
    () =>
      targetLanguage === "bn"
        ? t(locale, "detailPaper.translateToBn")
        : t(locale, "detailPaper.translateToEn"),
    [locale, targetLanguage]
  );

  function sectionLabel(key: DetailPaperSectionKey) {
    const fromI18n = t(locale, `detailPaper.sections.${key}`);
    if (fromI18n !== `detailPaper.sections.${key}`) return fromI18n;
    return getSectionLabel(key, locale === "bn" ? "bn" : "en");
  }

  function updateSection(key: keyof DetailPaperSections, html: string) {
    setSections((prev) => ({ ...prev, [key]: html }));
  }

  async function handleTranslate() {
    if (!hasSectionContent(sections)) {
      setFormState({ status: "error", message: t(locale, "detailPaper.emptyBody") });
      return;
    }

    setFormState({ status: "translating" });

    // Translate section bodies only, then compose with target-language static labels
    const translatedSections = emptySections();
    for (const key of DETAIL_PAPER_SECTION_KEYS) {
      const body = sections[key]?.trim();
      if (!body || body === "<p></p>") continue;
      const textOnly = body.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
      if (!textOnly) {
        // Keep media-only HTML as-is (no text to translate)
        translatedSections[key] = body;
        continue;
      }
      const result = await translateText(body, language, targetLanguage);
      if (result.error) {
        setFormState({ status: "error", message: result.error });
        return;
      }
      translatedSections[key] = result.translated;
    }

    setTranslatedBody(composeSectionsHtml(translatedSections, targetLanguage));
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
    setFormState({ status: "success", message: t(locale, "detailPaper.uploadSuccess") });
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
      <nav className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium uppercase tracking-[0.15em]">
        <Link
          href="/"
          className="text-teal hover:text-charcoal transition-colors duration-200"
        >
          {t(locale, "topic.home")}
        </Link>
        <span className="text-warm-grey/50" aria-hidden="true">
          /
        </span>
        <Link
          href={`/topics/${topicSlug}`}
          className="text-warm-grey hover:text-charcoal transition-colors duration-200"
        >
          {topicTitle}
        </Link>
      </nav>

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
        {topicQuestion && (
          <p className="text-sm text-warm-grey mt-2 max-w-[65ch] leading-relaxed">
            {topicQuestion}
          </p>
        )}
      </header>

      <section className="mb-10 max-w-[65ch] space-y-6">
        {lens && (
          <div>
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-1">
              {t(locale, "detailPaper.prefilledLens")}
            </span>
            <p className="text-base text-charcoal font-medium">{getLensName(lens, locale)}</p>
            <p className="text-sm text-warm-grey mt-1 italic">{getLensPrompt(lens, locale)}</p>
          </div>
        )}

        <div>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-1">
            {t(locale, "detailPaper.prefilledNote")}
          </span>
          <blockquote className="border-l-2 border-teal pl-4 text-sm text-charcoal italic leading-relaxed">
            {shortNote}
          </blockquote>
        </div>

        <div>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-1">
            {t(locale, "detailPaper.lockedLanguage")}
          </span>
          <p className="text-sm text-charcoal">
            {language === "en" ? t(locale, "detailPaper.english") : t(locale, "detailPaper.bengali")}
          </p>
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
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-4">
          {t(locale, "detailPaper.thesisSection")}
        </span>

        <div className="mb-8 p-6 md:p-8 border-2 border-teal/30 bg-teal-light/40">
          <h2 className="font-serif text-xl text-charcoal mb-2">
            {t(locale, "detailPaper.uploadThesis")}
          </h2>
          <p className="text-sm text-warm-grey leading-relaxed mb-6 max-w-prose">
            {t(locale, "detailPaper.uploadThesisHint")}
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            disabled={busy}
            onChange={handleDocumentUpload}
            className="sr-only"
            id="thesis_document_upload"
          />

          <div className="flex flex-wrap items-center gap-4">
            <Button
              type="button"
              disabled={busy}
              className="h-14 px-10 text-xs"
              onClick={() => fileInputRef.current?.click()}
            >
              {formState.status === "uploading"
                ? t(locale, "detailPaper.uploadingDocument")
                : t(locale, "detailPaper.uploadThesisButton")}
            </Button>
            {fileUrl && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener"
                className="text-sm font-medium text-teal hover:underline"
              >
                {t(locale, "detailPaper.viewUploadedFile")}
              </a>
            )}
          </div>
        </div>

        {!fileUrl && (
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-6">
            {t(locale, "detailPaper.orWriteInEditor")}
          </p>
        )}

        {!fileUrl &&
          DETAIL_PAPER_SECTION_KEYS.map((key) => (
            <div key={key} className="mb-8">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
                {sectionLabel(key)}
              </span>
              <RichTextEditor
                content={sections[key] || "<p></p>"}
                onChange={(html) => updateSection(key, html)}
                placeholder={`${sectionLabel(key)}…`}
                aria-label={sectionLabel(key)}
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
          onClick={() => router.push(`/topics/${topicSlug}/contribute`)}
        >
          {t(locale, "detailPaper.cancel")}
        </Button>
      </div>
    </div>
  );
}

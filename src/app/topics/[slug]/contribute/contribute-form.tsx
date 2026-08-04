"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { submitStatement, editStatement } from "@/lib/actions/statements";
import { translateText } from "@/lib/actions/translation";
import type { LensType } from "@/lib/types/lenses";
import type { Statement } from "@/lib/actions/statements";
import { getLensName, getLensDescription, getLensPrompt } from "@/lib/types/lenses";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

type Language = "en" | "bn";

export interface StatementWritingLink {
  statement_id: string;
  writing_id: string;
}

interface ContributeFormProps {
  topicId: string;
  topicSlug: string;
  topicTitle: string;
  lenses: LensType[];
  existingStatements: Statement[];
  statementWritingLinks: StatementWritingLink[];
}

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string };

function formatContributionDate(dateStr: string, locale: string): string {
  return new Date(dateStr).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ContributeForm({
  topicId,
  topicSlug,
  topicTitle,
  lenses,
  existingStatements,
  statementWritingLinks,
}: ContributeFormProps) {
  const router = useRouter();
  const { locale } = usePreferences();

  const statementsByLens = useMemo(() => {
    const map = new Map<number, Statement>();
    for (const stmt of existingStatements) {
      map.set(stmt.lens_type_id, stmt);
    }
    return map;
  }, [existingStatements]);

  const writingByStatement = useMemo(() => {
    const map = new Map<string, string>();
    for (const link of statementWritingLinks) {
      map.set(link.statement_id, link.writing_id);
    }
    return map;
  }, [statementWritingLinks]);

  const chronologicalStatements = useMemo(
    () =>
      [...existingStatements].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
    [existingStatements]
  );

  const [selectedLensId, setSelectedLensId] = useState<number | null>(() => {
    const firstOpen = lenses.find((l) => !statementsByLens.has(l.id));
    return firstOpen?.id ?? lenses[0]?.id ?? null;
  });

  const [selectedPanelStatementId, setSelectedPanelStatementId] = useState<string | null>(
    () => chronologicalStatements[chronologicalStatements.length - 1]?.id ?? null
  );

  const editingStatement =
    selectedLensId !== null ? statementsByLens.get(selectedLensId) ?? null : null;

  const selectedPanelStatement =
    chronologicalStatements.find((s) => s.id === selectedPanelStatementId) ?? null;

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
    if (existing) {
      setSelectedPanelStatementId(existing.id);
    }
  }

  function selectPanelStatement(statement: Statement) {
    setSelectedPanelStatementId(statement.id);
    selectLens(statement.lens_type_id);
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

    const savedStatementId = result.data?.id ?? editingStatement?.id;
    router.push(
      savedStatementId
        ? `/topics/${topicSlug}?statement=${savedStatementId}`
        : `/topics/${topicSlug}`
    );
  }

  const panelStatementLens =
    selectedPanelStatement &&
    lenses.find((l) => l.id === selectedPanelStatement.lens_type_id);

  const panelHasWriting =
    selectedPanelStatement &&
    writingByStatement.has(selectedPanelStatement.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(240px,320px)_1fr] gap-10 lg:gap-12">
      {/* Side panel: user's contributions on this topic */}
      <aside className="lg:sticky lg:top-24 lg:self-start border border-charcoal/10 p-5 md:p-6 bg-taupe/20">
        <div className="mb-4 pb-4 border-b border-charcoal/15">
          <h2 className="font-serif text-lg text-charcoal mb-1">
            {t(locale, "contribute.myContributionsSection")}
          </h2>
          {chronologicalStatements.length > 0 && (
            <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-teal">
              {t(locale, "contribute.contributionCount").replace(
                "{count}",
                String(chronologicalStatements.length)
              )}
            </span>
          )}
        </div>
        <p className="text-sm text-warm-grey mb-4 leading-relaxed">
          {t(locale, "contribute.myContributionsHint")}
        </p>

        {chronologicalStatements.length === 0 ? (
          <div className="text-sm text-warm-grey border border-dashed border-charcoal/20 p-5 bg-alabaster/50">
            <p className="font-medium text-charcoal mb-2">{t(locale, "contribute.myContributions")}</p>
            <p>{t(locale, "contribute.noContributionsYet")}</p>
          </div>
        ) : (
          <ul className="space-y-2 mb-6">
            {chronologicalStatements.map((stmt) => {
              const lens = lenses.find((l) => l.id === stmt.lens_type_id);
              const isSelected = selectedPanelStatementId === stmt.id;
              const hasWriting = writingByStatement.has(stmt.id);

              return (
                <li key={stmt.id}>
                  <button
                    type="button"
                    onClick={() => selectPanelStatement(stmt)}
                    className={[
                      "w-full text-left p-4 border transition-colors duration-200",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2",
                      isSelected
                        ? "border-teal bg-teal-light"
                        : "border-charcoal/15 hover:border-charcoal/40 bg-transparent",
                    ].join(" ")}
                  >
                    <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-teal block mb-1">
                      {lens ? getLensName(lens, locale) : "Lens"}
                      {hasWriting ? ` · ${t(locale, "contribute.hasDetailPaper")}` : ""}
                    </span>
                    <p className="content-font text-sm text-charcoal leading-snug line-clamp-3 mb-2">
                      {stmt.short_text}
                    </p>
                    <time
                      dateTime={stmt.created_at}
                      className="text-[10px] text-warm-grey uppercase tracking-wide"
                    >
                      {formatContributionDate(stmt.created_at, locale)}
                    </time>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {selectedPanelStatement && panelStatementLens && (
          <div className="border-t border-charcoal/15 pt-4 space-y-3">
            <p className="text-xs text-warm-grey leading-relaxed">
              {t(locale, "contribute.detailPaperForStatement")}
            </p>
            <Link
              href={`/topics/${topicSlug}/write?statement=${selectedPanelStatement.id}`}
              className="inline-flex h-10 w-full items-center justify-center bg-charcoal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-teal"
            >
              {panelHasWriting
                ? t(locale, "contribute.editDetailPaper")
                : t(locale, "contribute.writeDetailPaper")}
            </Link>
            <Link
              href={`/topics/${topicSlug}?statement=${selectedPanelStatement.id}`}
              className="inline-flex h-9 w-full items-center justify-center border border-charcoal/20 px-4 text-[10px] font-medium uppercase tracking-[0.15em] text-charcoal transition-colors duration-300 hover:border-teal hover:text-teal"
            >
              {t(locale, "contribute.viewInDiscussion")}
            </Link>
          </div>
        )}
      </aside>

      {/* Main: short contribution form */}
      <div>
        {selectedPanelStatement && panelStatementLens && (
          <aside
            className="mb-8 border border-teal/30 bg-teal-light/30 p-5"
            aria-label={t(locale, "contribute.selectedContributionContext")}
          >
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal block mb-2">
              {t(locale, "contribute.selectedContributionContext")}
            </span>
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-warm-grey mb-2">
              {getLensName(panelStatementLens, locale)}
            </p>
            <blockquote className="border-l-2 border-teal pl-4 text-sm text-charcoal italic leading-relaxed">
              {selectedPanelStatement.short_text}
            </blockquote>
          </aside>
        )}

        <div className="mb-8 pb-6 border-b border-charcoal/10">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-1">
            {t(locale, "contribute.topicContext")}
          </span>
          <p className="text-base text-charcoal font-medium">{topicTitle}</p>
        </div>

        {existingStatements.length > 0 && (
          <div className="border-l-2 border-teal pl-4 mb-10">
            <p className="text-sm text-teal font-medium mb-2">
              {existingStatements.length === 1
                ? t(locale, "contribute.oneContribution")
                : t(locale, "contribute.manyContributions").replace(
                    "{count}",
                    String(existingStatements.length)
                  )}
            </p>
            <p className="text-sm text-warm-grey">
              {t(locale, "contribute.multiLensHint")}
            </p>
          </div>
        )}

        <section className="mb-12">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
            {t(locale, "contribute.chooseLens")}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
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
                    {getLensName(lens, locale)}
                    {hasStatement ? ` · ${t(locale, "contribute.contributed")}` : ""}
                  </span>
                  <p className="text-sm text-charcoal leading-relaxed mb-3">
                    {getLensDescription(lens, locale)}
                  </p>
                  <p className="text-xs text-warm-grey italic leading-relaxed">
                    {getLensPrompt(lens, locale)}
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
                  {t(locale, "contribute.lensLabel")}
                </span>
                <p className="text-base text-charcoal font-medium">
                  {getLensName(selectedLens, locale)}
                </p>
                <p className="text-sm text-warm-grey mt-1 italic">
                  {getLensPrompt(selectedLens, locale)}
                </p>
              </div>
            )}

            {!isEditing && (
              <div className="mb-8">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
                  {t(locale, "contribute.writingIn")}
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
                        {lang === "en"
                          ? t(locale, "detailPaper.english")
                          : t(locale, "detailPaper.bengali")}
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
                label={t(locale, "contribute.yourStatement")}
                placeholder={t(locale, "contribute.statementPlaceholder")}
                rows={5}
                value={statementText}
                onChange={(e) => setStatementText(e.target.value)}
                maxLength={charLimit}
                required
                disabled={isSubmitting}
                className="content-font"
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
                    ? t(locale, "contribute.saving")
                    : t(locale, "contribute.submitting")
                  : isEditing
                    ? t(locale, "contribute.saveChanges")
                    : t(locale, "contribute.submitStatement")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={isSubmitting}
                onClick={() => router.push(`/topics/${topicSlug}`)}
              >
                {t(locale, "detailPaper.cancel")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

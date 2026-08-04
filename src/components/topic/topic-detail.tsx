"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";
import { Heptagon } from "@/components/heptagon/heptagon";
import { StatusBadge } from "./status-badge";
import type { TopicStatus } from "@/lib/types/roles";
import type { LensType } from "@/lib/types/lenses";
import { getLensName } from "@/lib/types/lenses";

// ---------- Types ----------

interface StatementSummary {
  id: string;
  short_text: string;
  source_language: string;
  translated_text: string | null;
  is_featured: boolean;
  author: { id: string; name: string; profession: string | null };
  writing_id?: string | null;
}

interface LensWithStatements {
  lens: LensType;
  statements: StatementSummary[];
  contributorCount: number;
}

interface Profile {
  id: string;
  name: string;
  profession: string | null;
}

interface SelectedContributionContext {
  id: string;
  short_text: string;
  lens: LensType;
}

interface TopicDetailProps {
  topic: {
    id: string;
    title: string;
    slug: string;
    central_question: string;
    description: string | null;
    framing_note: string | null;
    status: TopicStatus;
    start_date: string | null;
    end_date: string | null;
  };
  sutradhar: Profile | null;
  lenses: LensWithStatements[];
  totalContributors: number;
  comprehensiveDocumentHtml?: string | null;
  synthesisContent?: string | null;
  selectedContribution?: SelectedContributionContext | null;
}

// ---------- Helpers ----------

function formatDate(dateStr: string, locale: string): string {
  return new Date(dateStr).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getTimeLabel(endDate: string | null, status: TopicStatus, locale: string): string | null {
  if (!endDate) return null;
  const end = new Date(endDate);
  const now = new Date();
  const diffMs = end.getTime() - now.getTime();

  if (diffMs <= 0 || status === "archived" || status === "mature") {
    const label = locale === "bn" ? "বন্ধ" : "Closed";
    return `${label} ${formatDate(endDate, locale)}`;
  }

  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const remaining = locale === "bn" ? "বাকি" : "remaining";

  if (diffDays === 1) return locale === "bn" ? "১ দিন বাকি" : "1 day remaining";
  if (diffDays < 30) return `${diffDays} ${locale === "bn" ? "দিন" : "days"} ${remaining}`;
  const diffMonths = Math.ceil(diffDays / 30);
  return `${diffMonths} ${locale === "bn" ? "মাস" : "months"} ${remaining}`;
}

// ---------- Component ----------

export function TopicDetail({
  topic,
  sutradhar,
  lenses,
  totalContributors,
  comprehensiveDocumentHtml = null,
  synthesisContent = null,
  selectedContribution = null,
}: TopicDetailProps) {
  const { locale } = usePreferences();
  const [activeLens, setActiveLens] = useState<number | null>(() =>
    selectedContribution ? selectedContribution.lens.id : null
  );

  useEffect(() => {
    if (!selectedContribution) return;
    const el = document.getElementById(`statement-${selectedContribution.id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [selectedContribution]);

  const isArchived = topic.status === "archived" || topic.status === "mature";
  const canContribute =
    topic.status === "active" &&
    (!topic.end_date || new Date(topic.end_date).getTime() > Date.now());

  // Build heptagon data
  const heptagonLensData = lenses.map((l) => ({
    lensId: l.lens.id,
    name: locale === "bn" ? l.lens.name_bn : l.lens.name_en,
    contributorCount: l.contributorCount,
    hasFeatured: l.statements.some((s) => s.is_featured),
  }));

  // Filter lenses to show
  const visibleLenses = activeLens
    ? lenses.filter((l) => l.lens.id === activeLens)
    : lenses;

  // Unique contributors
  const contributorsMap = new Map<string, { name: string; profession: string | null }>();
  for (const lensGroup of lenses) {
    for (const stmt of lensGroup.statements) {
      if (!contributorsMap.has(stmt.author.id)) {
        contributorsMap.set(stmt.author.id, {
          name: stmt.author.name,
          profession: stmt.author.profession,
        });
      }
    }
  }
  const contributors = Array.from(contributorsMap.values());

  const timeLabel = getTimeLabel(topic.end_date, topic.status, locale);
  const sutradharLabel = locale === "bn" ? "সূত্রধর" : "Sutradhar";
  const fromLabel = locale === "bn" ? "থেকে" : "From";
  const contributorsLabel = locale === "bn" ? "অবদানকারী" : "Contributors";
  const contributeLabel = locale === "bn" ? "অবদান রাখুন" : "Contribute";
  const allLensesLabel = locale === "bn" ? "সব দৃষ্টিকোণ দেখান" : "Show all lenses";
  const noStatementsLabel = locale === "bn"
    ? (isArchived ? "এই দৃষ্টিকোণের জন্য কোনো বিবৃতি রেকর্ড করা হয়নি।" : "এই দৃষ্টিকোণের জন্য এখনো কোনো বিবৃতি নেই।")
    : (isArchived ? "No statements were recorded for this lens." : "No statements yet for this lens.");

  function handleLensClick(lensId: number) {
    setActiveLens(activeLens === lensId ? null : lensId);
  }

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      {/* Navigation */}
      <nav className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium uppercase tracking-[0.15em]">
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
          href="/topics"
          className="text-warm-grey hover:text-charcoal transition-colors duration-200"
        >
          {t(locale, "nav.topics")}
        </Link>
      </nav>

      {/* A. Topic header */}
      <header className="mb-12 pb-8 border-b border-charcoal/15">
        <div className="mb-4">
          <StatusBadge status={topic.status} />
        </div>
        <h1 className="font-serif text-3xl md:text-4xl font-normal leading-tight text-charcoal mb-4">
          {topic.title}
        </h1>
        {topic.central_question && (
          <p className="text-lg text-warm-grey leading-relaxed mb-4 max-w-prose">
            {topic.central_question}
          </p>
        )}
        {topic.description && (
          <div className="mb-4 max-w-prose">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-2">
              {t(locale, "topic.description")}
            </span>
            <p className="text-base text-charcoal leading-relaxed whitespace-pre-wrap">
              {topic.description}
            </p>
          </div>
        )}
        {topic.framing_note && (
          <div className="mb-6 max-w-prose border-l-2 border-teal/40 pl-4">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal block mb-2">
              {t(locale, "topic.topicSynthesis")}
            </span>
            <p className="text-base text-charcoal leading-relaxed whitespace-pre-wrap">
              {topic.framing_note}
            </p>
            <p className="mt-2 text-xs text-warm-grey">
              {t(locale, "topic.topicSynthesisHint")}
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-warm-grey">
          {sutradhar && (
            <span>{sutradharLabel}: <span className="text-charcoal">{sutradhar.name}</span></span>
          )}
          {topic.start_date && (
            <span>{fromLabel} {formatDate(topic.start_date, locale)}</span>
          )}
          {timeLabel && <span>{timeLabel}</span>}
        </div>

        {/* Contribute CTA for active topics */}
        {canContribute && (
          <div className="mt-6">
            <Link
              href={`/topics/${topic.slug}/contribute`}
              className="inline-flex h-10 items-center bg-teal px-6 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-charcoal"
            >
              {contributeLabel}
            </Link>
          </div>
        )}
      </header>

      {/* Archived documents */}
      {(comprehensiveDocumentHtml || synthesisContent) && (
        <section className="mb-16 border border-charcoal/10 p-6 md:p-8">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal block mb-4">
            {t(locale, "topic.comprehensiveDocument")}
          </span>
          {synthesisContent && (
            <div className="mb-10">
              <h2 className="font-serif text-xl text-charcoal mb-3">
                {t(locale, "topic.closingSynthesis")}
              </h2>
              <div className="text-base text-charcoal leading-relaxed whitespace-pre-wrap max-w-prose">
                {synthesisContent.replace(/^"|"$/g, "")}
              </div>
            </div>
          )}
          {comprehensiveDocumentHtml && (
            <div
              className="text-sm text-charcoal leading-relaxed [&_h1]:font-serif [&_h1]:text-2xl [&_h1]:mb-4 [&_h2]:font-serif [&_h2]:text-lg [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:mt-6 [&_h3]:mb-2 [&_blockquote]:border-l-2 [&_blockquote]:border-teal [&_blockquote]:pl-4 [&_blockquote]:my-4 [&_a]:text-teal [&_ol]:list-decimal [&_ol]:pl-5"
              dangerouslySetInnerHTML={{ __html: comprehensiveDocumentHtml }}
            />
          )}
        </section>
      )}

      {/* B. Heptagon — clickable to filter */}
      <div className="flex flex-col items-center mb-16">
        <Heptagon
          lensData={heptagonLensData}
          isArchived={isArchived}
          size={400}
          activeLens={activeLens}
          onLensClick={handleLensClick}
        />
        {activeLens && (
          <button
            type="button"
            onClick={() => setActiveLens(null)}
            className="mt-4 text-xs font-medium uppercase tracking-[0.15em] text-teal border border-teal px-4 py-2 transition-colors duration-300 hover:bg-teal hover:text-alabaster cursor-pointer"
          >
            {allLensesLabel}
          </button>
        )}
      </div>

      {/* C. Lens sections (discussion) */}
      <div className="mb-16">
        {selectedContribution && (
          <aside
            className="mb-10 border border-teal/40 bg-teal-light/30 p-5 md:p-6"
            aria-label={t(locale, "topic.selectedContribution")}
          >
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal block mb-2">
              {t(locale, "topic.selectedContribution")}
            </span>
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-warm-grey mb-2">
              {getLensName(selectedContribution.lens, locale)}
            </p>
            <blockquote className="content-font border-l-2 border-teal pl-4 text-sm text-charcoal italic leading-relaxed mb-2">
              {selectedContribution.short_text}
            </blockquote>
            <p className="text-xs text-warm-grey">
              {t(locale, "topic.selectedContributionHint")}
            </p>
          </aside>
        )}

        {visibleLenses.map((lensGroup) => {
          const lensName = locale === "bn" ? lensGroup.lens.name_bn : lensGroup.lens.name_en;
          const lensDesc = locale === "bn" ? lensGroup.lens.description_bn : lensGroup.lens.description_en;

          return (
            <section key={lensGroup.lens.id} className="mb-12">
              <div className="mb-4">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal">
                  {lensName}
                </span>
                {lensDesc && (
                  <p className="text-sm text-warm-grey mt-1">{lensDesc}</p>
                )}
              </div>

              {lensGroup.statements.length === 0 ? (
                <p className="text-sm text-warm-grey/60 py-4 border-t border-charcoal/10">
                  {noStatementsLabel}
                </p>
              ) : (
                <div>
                  {lensGroup.statements.map((stmt) => {
                    // Show translated text when locale differs from source language
                    const showTranslation = locale !== stmt.source_language && stmt.translated_text;
                    const primaryText = stmt.short_text;
                    const secondaryText = showTranslation ? stmt.translated_text : null;

                    return (
                      <div
                        id={`statement-${stmt.id}`}
                        key={stmt.id}
                        className={[
                          "py-5 border-t border-charcoal/10 transition-colors duration-300 hover:bg-taupe/40 scroll-mt-24",
                          stmt.is_featured ? "border-l-2 border-l-teal pl-4" : "pl-0",
                          selectedContribution?.id === stmt.id
                            ? "bg-teal-light/50 ring-2 ring-teal/40 ring-inset"
                            : "",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div>
                            <span className="text-sm font-medium text-charcoal">{stmt.author.name}</span>
                            {stmt.author.profession && (
                              <span className="text-xs text-warm-grey ml-2">{stmt.author.profession}</span>
                            )}
                          </div>
                          <span className="text-xs text-warm-grey/70 font-medium tracking-wide flex-shrink-0">
                            {stmt.source_language === "bn" ? "BN" : "EN"}
                          </span>
                        </div>

                        <p className="content-font text-base text-charcoal leading-relaxed">
                          {primaryText}
                        </p>

                        {secondaryText && (
                          <p className="content-font mt-2 border-l-2 border-charcoal/15 pl-3 text-sm italic text-warm-grey leading-relaxed">
                            {secondaryText}
                          </p>
                        )}

                        <div className="flex gap-4 mt-3">
                          {stmt.writing_id ? (
                            <Link
                              href={`/topics/${topic.slug}/repository/${stmt.author.id}/${stmt.writing_id}`}
                              className="text-xs text-teal hover:underline transition-colors duration-300"
                            >
                              {t(locale, "detailPaper.readDetailPaper")}
                            </Link>
                          ) : null}
                          <Link
                            href={`/topics/${topic.slug}/repository/${stmt.author.id}`}
                            className="text-xs text-teal hover:underline transition-colors duration-300"
                          >
                            {t(locale, "detailPaper.openRepository")}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* D. Sutradhar attribution when synthesis is present */}
      {topic.framing_note && sutradhar && (
        <section className="border-t border-charcoal/15 pt-10 mb-12">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-4">
            {t(locale, "topic.sutradharNote")}
          </span>
          <div className="max-w-prose">
            <p className="text-sm font-medium text-charcoal mb-2">{sutradhar.name}</p>
            <p className="text-sm text-warm-grey leading-relaxed">
              {locale === "bn"
                ? "উপরের বিষয় সংশ্লেষণ সূত্রধরের নির্দেশনা।"
                : "The topic synthesis above is the Sutradhar's orientation for this dialogue."}
            </p>
          </div>
        </section>
      )}

      {/* E. Contributors */}
      {contributors.length > 0 && (
        <section className="border-t border-charcoal/15 pt-10">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
            {contributorsLabel} ({totalContributors})
          </span>
          <ul className="flex flex-wrap gap-x-8 gap-y-2">
            {contributors.map((c) => (
              <li key={c.name} className="text-sm text-charcoal">
                {c.name}
                {c.profession && (
                  <span className="text-warm-grey ml-1">· {c.profession}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

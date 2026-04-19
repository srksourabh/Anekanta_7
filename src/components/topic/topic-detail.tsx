"use client";

import { useState } from "react";
import Link from "next/link";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";
import { Heptagon } from "@/components/heptagon/heptagon";
import { StatusBadge } from "./status-badge";
import type { TopicStatus } from "@/lib/types/roles";
import type { LensType } from "@/lib/types/lenses";

// ---------- Types ----------

interface StatementSummary {
  id: string;
  short_text: string;
  source_language: string;
  translated_text: string | null;
  is_featured: boolean;
  author: { id: string; name: string; profession: string | null };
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

interface TopicDetailProps {
  topic: {
    id: string;
    title: string;
    slug: string;
    central_question: string;
    framing_note: string | null;
    status: TopicStatus;
    start_date: string | null;
    end_date: string | null;
  };
  sutradhar: Profile | null;
  lenses: LensWithStatements[];
  totalContributors: number;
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

export function TopicDetail({ topic, sutradhar, lenses, totalContributors }: TopicDetailProps) {
  const { locale } = usePreferences();
  const [activeLens, setActiveLens] = useState<number | null>(null);

  const isArchived = topic.status === "archived" || topic.status === "mature";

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
      {/* A. Topic header */}
      <header className="mb-12 pb-8 border-b border-charcoal/15">
        <div className="mb-4">
          <StatusBadge status={topic.status} />
        </div>
        <h1 className="font-serif text-3xl md:text-4xl font-normal leading-tight text-charcoal mb-4">
          {topic.title}
        </h1>
        {topic.central_question && (
          <p className="text-lg text-warm-grey leading-relaxed mb-6 max-w-prose">
            {topic.central_question}
          </p>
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
        {topic.status === "active" && (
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

      {/* C. Lens sections */}
      <div className="mb-16">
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
                        key={stmt.id}
                        className={[
                          "py-5 border-t border-charcoal/10 transition-colors duration-300 hover:bg-taupe/40",
                          stmt.is_featured ? "border-l-2 border-l-teal pl-4" : "pl-0",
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

                        <p className="text-base text-charcoal leading-relaxed">
                          {primaryText}
                        </p>

                        {secondaryText && (
                          <p className="text-sm text-warm-grey leading-relaxed mt-2 pl-3 border-l border-charcoal/10 italic">
                            {secondaryText}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* D. Sutradhar's note */}
      {topic.framing_note && sutradhar && (
        <section className="border-t border-charcoal/15 pt-10 mb-12">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-4">
            {locale === "bn" ? "সূত্রধরের নোট" : "Sutradhar's Note"}
          </span>
          <div className="max-w-prose">
            <p className="text-sm font-medium text-charcoal mb-2">{sutradhar.name}</p>
            <p className="text-base text-charcoal leading-relaxed">{topic.framing_note}</p>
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

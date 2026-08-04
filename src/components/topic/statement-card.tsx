"use client";

import Link from "next/link";
import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

interface StatementCardProps {
  authorId: string;
  authorName: string;
  profession: string | null;
  statementText: string;
  isFeatured: boolean;
  sourceLanguage: string;
  topicSlug: string;
  writingId: string | null;
}

export function StatementCard({
  authorId,
  authorName,
  profession,
  statementText,
  isFeatured,
  sourceLanguage,
  topicSlug,
  writingId,
}: StatementCardProps) {
  const { locale } = usePreferences();
  const langLabel = sourceLanguage === "bn" ? "BN" : "EN";

  return (
    <div
      className={[
        "py-5",
        "border-t border-charcoal/10",
        "transition-colors duration-300",
        "hover:bg-taupe/40",
        isFeatured ? "border-l-2 border-l-teal pl-4" : "pl-0",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <span className="text-sm font-medium text-charcoal">{authorName}</span>
          {profession && (
            <span className="text-xs text-warm-grey ml-2">{profession}</span>
          )}
        </div>
        <span className="text-xs text-warm-grey/70 font-medium tracking-wide flex-shrink-0">
          {langLabel}
        </span>
      </div>

      <p className="text-base text-charcoal leading-relaxed mb-3">
        {statementText}
      </p>

      <div className="flex gap-4">
        <Link
          href={`/topics/${topicSlug}/repository/${authorId}/journey`}
          className="text-xs text-teal hover:underline transition-colors duration-300"
        >
          View journey
        </Link>
        {writingId ? (
          <Link
            href={`/topics/${topicSlug}/repository/${authorId}/${writingId}`}
            className="text-xs text-teal hover:underline transition-colors duration-300"
          >
            {t(locale, "detailPaper.readDetailPaper")}
          </Link>
        ) : null}
        <Link
          href={`/topics/${topicSlug}/repository/${authorId}`}
          className="text-xs text-teal hover:underline transition-colors duration-300"
        >
          {t(locale, "detailPaper.openRepository")}
        </Link>
      </div>
    </div>
  );
}

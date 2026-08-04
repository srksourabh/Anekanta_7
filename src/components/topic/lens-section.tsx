import type { LensType } from "@/lib/types/lenses";
import type { StatementSummary } from "@/lib/actions/topics";
import { StatementCard } from "./statement-card";

interface LensSectionProps {
  lens: LensType;
  statements: StatementSummary[];
  isArchived: boolean;
  topicSlug: string;
}

export function LensSection({
  lens,
  statements,
  isArchived,
  topicSlug,
}: LensSectionProps) {
  return (
    <section className="mb-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-teal">
          {lens.name_en}
        </span>
        {lens.description_en && (
          <p className="text-sm text-warm-grey mt-1">{lens.description_en}</p>
        )}
      </div>

      {statements.length === 0 ? (
        <p className="text-sm text-warm-grey/60 py-4 border-t border-charcoal/10">
          {isArchived
            ? "No statements were recorded for this lens."
            : "No statements yet for this lens."}
        </p>
      ) : (
        <div>
          {statements.map((statement) => (
            <StatementCard
              key={statement.id}
              authorId={statement.author.id}
              authorName={statement.author.name}
              profession={statement.author.profession}
              statementText={statement.short_text}
              isFeatured={statement.is_featured}
              sourceLanguage={statement.source_language}
              topicSlug={topicSlug}
              writingId={statement.writing_id}
            />
          ))}
        </div>
      )}
    </section>
  );
}

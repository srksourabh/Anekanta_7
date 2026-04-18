import Link from "next/link";
import { HeptagonMini } from "@/components/heptagon/heptagon-mini";
import type { TopicStatus } from "@/lib/types/roles";

interface LensDatum {
  lensId: number;
  contributorCount: number;
}

interface TopicCardProps {
  title: string;
  slug: string;
  sutradharName: string | null;
  status: TopicStatus;
  endDate: string | null;
  contributorCount: number;
  lensData: LensDatum[];
}

function formatTimeRemaining(endDate: string): string {
  const end = new Date(endDate);
  const now = new Date();
  const diffMs = end.getTime() - now.getTime();

  if (diffMs <= 0) {
    return `Closed ${end.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`;
  }

  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return "1 day remaining";
  if (diffDays < 30) return `${diffDays} days remaining`;

  const diffMonths = Math.ceil(diffDays / 30);
  if (diffMonths === 1) return "1 month remaining";
  return `${diffMonths} months remaining`;
}

export function TopicCard({
  title,
  slug,
  sutradharName,
  status,
  endDate,
  contributorCount,
  lensData,
}: TopicCardProps) {
  const timeLabel = endDate
    ? formatTimeRemaining(endDate)
    : status === "archived"
    ? "Closed"
    : null;

  return (
    <Link
      href={`/topics/${slug}`}
      className={[
        "group block",
        "border-t border-charcoal/20",
        "pt-6 pb-8 px-0",
        "transition-colors duration-500",
        "hover:bg-taupe",
        "cursor-pointer",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2
            className={[
              "font-serif text-2xl font-normal leading-snug",
              "text-charcoal",
              "transition-colors duration-500",
              "group-hover:text-teal",
              "mb-2",
            ].join(" ")}
          >
            {title}
          </h2>

          {sutradharName && (
            <p className="text-sm text-warm-grey mb-3">
              Sutradhar: {sutradharName}
            </p>
          )}

          <div className="flex items-center gap-4">
            {timeLabel && (
              <span className="text-xs text-warm-grey">{timeLabel}</span>
            )}
            <span className="text-xs text-warm-grey">
              {contributorCount} {contributorCount === 1 ? "contributor" : "contributors"}
            </span>
          </div>
        </div>

        <div className="flex-shrink-0 pt-1">
          <HeptagonMini lensData={lensData} size={48} />
        </div>
      </div>
    </Link>
  );
}

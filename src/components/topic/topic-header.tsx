import type { TopicStatus } from "@/lib/types/roles";
import { StatusBadge } from "./status-badge";

interface TopicHeaderProps {
  title: string;
  centralQuestion: string;
  sutradharName: string | null;
  startDate: string | null;
  endDate: string | null;
  status: TopicStatus;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getTimeLabel(endDate: string | null, status: TopicStatus): string | null {
  if (!endDate) return null;

  const end = new Date(endDate);
  const now = new Date();
  const diffMs = end.getTime() - now.getTime();

  if (diffMs <= 0 || status === "archived" || status === "mature") {
    return `Closed ${formatDate(endDate)}`;
  }

  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return "1 day remaining";
  if (diffDays < 30) return `${diffDays} days remaining`;
  const diffMonths = Math.ceil(diffDays / 30);
  return `${diffMonths === 1 ? "1 month" : `${diffMonths} months`} remaining`;
}

export function TopicHeader({
  title,
  centralQuestion,
  sutradharName,
  startDate,
  endDate,
  status,
}: TopicHeaderProps) {
  const timeLabel = getTimeLabel(endDate, status);

  return (
    <header className="mb-12 pb-8 border-b border-charcoal/15">
      <div className="mb-4">
        <StatusBadge status={status} />
      </div>

      <h1 className="font-serif text-3xl md:text-4xl font-normal leading-tight text-charcoal mb-4">
        {title}
      </h1>

      {centralQuestion && (
        <p className="text-lg text-warm-grey leading-relaxed mb-6 max-w-prose">
          {centralQuestion}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-warm-grey">
        {sutradharName && (
          <span>Sutradhar: <span className="text-charcoal">{sutradharName}</span></span>
        )}
        {startDate && (
          <span>From {formatDate(startDate)}</span>
        )}
        {timeLabel && (
          <span>{timeLabel}</span>
        )}
      </div>
    </header>
  );
}

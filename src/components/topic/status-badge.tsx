import type { TopicStatus } from "@/lib/types/roles";

interface StatusBadgeProps {
  status: TopicStatus;
}

const statusConfig: Record<TopicStatus, { label: string; colorClass: string }> = {
  active: { label: "Active", colorClass: "text-teal" },
  archived: { label: "Archived", colorClass: "text-warm-grey" },
  proposed: { label: "Proposed", colorClass: "text-charcoal" },
  approved: { label: "Approved", colorClass: "text-charcoal" },
  mature: { label: "Mature", colorClass: "text-charcoal" },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] ?? { label: status, colorClass: "text-charcoal" };

  return (
    <span
      className={[
        "text-xs font-medium uppercase tracking-[0.2em]",
        config.colorClass,
      ].join(" ")}
    >
      {config.label}
    </span>
  );
}

import type { ActivitySegment } from "@/lib/actions/admin";

/** ISO week key: 2026-W32 */
export function getIsoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getSegmentKey(iso: string, segment: ActivitySegment): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "unknown";
  if (segment === "week") return getIsoWeekKey(d);
  if (segment === "month") {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  return String(d.getFullYear());
}

export function formatSegmentLabel(key: string, segment: ActivitySegment): string {
  if (key === "unknown") return "Unknown";
  if (segment === "year") return key;
  if (segment === "month") {
    const [y, m] = key.split("-");
    const month = Number(m);
    const date = new Date(Number(y), month - 1, 1);
    return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }
  // week: 2026-W32 → label with week range
  const match = /^(\d{4})-W(\d{2})$/.exec(key);
  if (!match) return key;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const day = jan4.getUTCDay() || 7;
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - day + 1 + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const fmt = (d: Date) =>
    d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  return `Week ${week}, ${year} (${fmt(monday)} – ${fmt(sunday)})`;
}

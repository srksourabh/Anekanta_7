import type { TopicStatus } from "@/lib/types/roles";

export interface TopicLifecycleFields {
  status: TopicStatus;
  end_date: string | null;
  sutradhar_id?: string | null;
}

/** True when end_date has passed (archived topics are not "expired" for gating). */
export function isTopicExpired(topic: TopicLifecycleFields, now = new Date()): boolean {
  if (topic.status === "archived") return false;
  if (!topic.end_date) return false;
  return new Date(topic.end_date).getTime() <= now.getTime();
}

/**
 * Closing room: past expiry or explicitly mature, not yet archived.
 * Public cannot see the topic; Sutradhar prepares narrative + documents.
 */
export function isTopicInClosing(topic: TopicLifecycleFields, now = new Date()): boolean {
  if (topic.status === "archived") return false;
  if (topic.status === "mature") return true;
  return isTopicExpired(topic, now);
}

/** Listed on home / topics as open for contribution. */
export function isTopicPubliclyListed(topic: TopicLifecycleFields, now = new Date()): boolean {
  return topic.status === "active" && !isTopicExpired(topic, now);
}

/**
 * Readable by anonymous visitors.
 * Archived = public archive. Active before expiry = public. Closing = private.
 */
export function isTopicPubliclyReadable(topic: TopicLifecycleFields, now = new Date()): boolean {
  if (topic.status === "archived") return true;
  if (topic.status === "active" && !isTopicExpired(topic, now)) return true;
  return false;
}

export function canViewerAccessTopic(
  topic: TopicLifecycleFields,
  viewer: { userId: string | null; isAdmin: boolean },
  now = new Date()
): boolean {
  if (isTopicPubliclyReadable(topic, now)) return true;
  if (viewer.isAdmin) return true;
  if (viewer.userId && topic.sutradhar_id && viewer.userId === topic.sutradhar_id) {
    return true;
  }
  return false;
}

/** Contributions only while publicly active (not expired). */
export function canAcceptContributions(topic: TopicLifecycleFields, now = new Date()): boolean {
  return isTopicPubliclyListed(topic, now);
}

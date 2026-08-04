"use server";

import { createClient } from "@/lib/supabase/server";

export type NotificationType =
  | "sutradhar_invite"
  | "drashta_invite"
  | "contribution_new"
  | "application_decision"
  | "moderation_action"
  | "topic_status"
  | "synthesis_published"
  | "analysis_ready"
  | "system";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  href: string | null;
  topic_id: string | null;
  actor_id: string | null;
  read_at: string | null;
  created_at: string;
  metadata: Record<string, unknown>;
}

export async function createNotification(input: {
  recipientId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  href?: string | null;
  topicId?: string | null;
  actorId?: string | null;
  metadata?: Record<string, unknown>;
  /** Allow notifying the acting user (e.g. invite claim confirmation). */
  allowSelf?: boolean;
}): Promise<{ id: string | null; error: string | null }> {
  if (!input.recipientId) {
    return { id: null, error: "recipientId required" };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (
    !input.allowSelf &&
    userData.user?.id &&
    userData.user.id === input.recipientId
  ) {
    return { id: null, error: null };
  }

  const { data, error } = await supabase.rpc("create_notification", {
    p_recipient_id: input.recipientId,
    p_type: input.type,
    p_title: input.title,
    p_body: input.body ?? null,
    p_href: input.href ?? null,
    p_topic_id: input.topicId ?? null,
    p_actor_id: input.actorId ?? userData.user?.id ?? null,
    p_metadata: input.metadata ?? {},
  });

  if (error) {
    console.error("create_notification failed:", error.message);
    return { id: null, error: error.message };
  }

  return { id: data as string, error: null };
}

export async function getMyNotifications(limit = 30): Promise<{
  data: AppNotification[] | null;
  unreadCount: number;
  error: string | null;
}> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { data: null, unreadCount: 0, error: "Authentication required." };
  }

  const [{ data: rows, error }, { count }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, type, title, body, href, topic_id, actor_id, read_at, created_at, metadata")
      .eq("recipient_id", userData.user.id)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userData.user.id)
      .is("read_at", null),
  ]);

  if (error) {
    return { data: null, unreadCount: 0, error: error.message };
  }

  const data: AppNotification[] = (rows ?? []).map((row) => ({
    id: row.id as string,
    type: row.type as NotificationType,
    title: row.title as string,
    body: (row.body as string | null) ?? null,
    href: (row.href as string | null) ?? null,
    topic_id: (row.topic_id as string | null) ?? null,
    actor_id: (row.actor_id as string | null) ?? null,
    read_at: (row.read_at as string | null) ?? null,
    created_at: row.created_at as string,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
  }));

  return { data, unreadCount: count ?? 0, error: null };
}

export async function markNotificationRead(notificationId: string): Promise<{
  error: string | null;
}> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { error: "Authentication required." };
  }

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("recipient_id", userData.user.id)
    .is("read_at", null);

  return { error: error?.message ?? null };
}

export async function markAllNotificationsRead(): Promise<{
  error: string | null;
}> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { error: "Authentication required." };
  }

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", userData.user.id)
    .is("read_at", null);

  return { error: error?.message ?? null };
}

/** Notify distinct statement authors + writing authors on a topic (excludes actor). */
export async function notifyTopicContributors(input: {
  topicId: string;
  type: NotificationType;
  title: string;
  body?: string;
  href: string;
  actorId?: string;
}): Promise<void> {
  const supabase = await createClient();
  const [{ data: statements }, { data: writings }, { data: topic }] =
    await Promise.all([
      supabase
        .from("statements")
        .select("author_id")
        .eq("topic_id", input.topicId)
        .neq("status", "deleted"),
      supabase
        .from("drashta_writings")
        .select("author_id")
        .eq("topic_id", input.topicId),
      supabase.from("topics").select("sutradhar_id").eq("id", input.topicId).single(),
    ]);

  const recipients = new Set<string>();
  for (const row of statements ?? []) {
    if (row.author_id) recipients.add(row.author_id as string);
  }
  for (const row of writings ?? []) {
    if (row.author_id) recipients.add(row.author_id as string);
  }
  if (topic?.sutradhar_id) {
    recipients.add(topic.sutradhar_id as string);
  }

  for (const recipientId of recipients) {
    if (input.actorId && recipientId === input.actorId) continue;
    await createNotification({
      recipientId,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href,
      topicId: input.topicId,
      actorId: input.actorId,
    });
  }
}

/** Notify every admin profile (for pending applications, etc.). */
export async function notifyAdmins(input: {
  type: NotificationType;
  title: string;
  body?: string;
  href: string;
  actorId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const supabase = await createClient();
  const { data: admins } = await supabase
    .from("profiles")
    .select("id")
    .eq("global_role", "admin");

  for (const admin of admins ?? []) {
    await createNotification({
      recipientId: admin.id as string,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href,
      actorId: input.actorId,
      metadata: input.metadata,
    });
  }
}

"use server";

import { createClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------------
// Shared return shapes
// ---------------------------------------------------------------------------

export interface ModerationEvent {
  id: string;
  topic_id: string;
  acted_by: string;
  target_statement_id: string | null;
  action: string;
  notes: string | null;
  created_at: string;
  actor_name: string | null;
}

export interface StatementVersion {
  id: string;
  statement_id: string;
  short_text: string;
  edited_by: string;
  edit_reason: string | null;
  created_at: string;
  editor_name: string | null;
}

// ---------------------------------------------------------------------------
// getModerationLog
// ---------------------------------------------------------------------------

export async function getModerationLog(topicId: string): Promise<{
  data: ModerationEvent[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  // Verify caller is Sutradhar of this topic or admin
  const { data: callerProfile, error: profileError } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  if (profileError || !callerProfile) {
    return { data: null, error: "Profile not found." };
  }

  const isAdmin = callerProfile.global_role === "admin";

  if (!isAdmin) {
    const { data: topicRow } = await supabase
      .from("topics")
      .select("sutradhar_id")
      .eq("id", topicId)
      .single();

    if (!topicRow || topicRow.sutradhar_id !== userData.user.id) {
      return { data: null, error: "Access denied. Sutradhar or Admin required." };
    }
  }

  const { data: events, error: eventsError } = await supabase
    .from("moderation_events")
    .select("*")
    .eq("topic_id", topicId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (eventsError) {
    return { data: null, error: eventsError.message };
  }

  // Fetch actor names
  const actorIds = [...new Set((events ?? []).map((e) => e.acted_by as string))];
  const actorMap = new Map<string, string>();

  if (actorIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", actorIds);

    for (const p of profiles ?? []) {
      actorMap.set(p.id as string, p.name as string);
    }
  }

  const result: ModerationEvent[] = (events ?? []).map((e) => ({
    id: e.id as string,
    topic_id: e.topic_id as string,
    acted_by: e.acted_by as string,
    target_statement_id: (e.target_statement_id as string | null) ?? null,
    action: e.action as string,
    notes: (e.notes as string | null) ?? null,
    created_at: e.created_at as string,
    actor_name: actorMap.get(e.acted_by as string) ?? null,
  }));

  return { data: result, error: null };
}

// ---------------------------------------------------------------------------
// getStatementVersions
// ---------------------------------------------------------------------------

export async function getStatementVersions(statementId: string): Promise<{
  data: StatementVersion[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  // Find the topic for this statement
  const { data: stmt, error: stmtError } = await supabase
    .from("statements")
    .select("topic_id")
    .eq("id", statementId)
    .single();

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  // Verify caller is Sutradhar of the topic or admin
  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  const isAdmin = callerProfile?.global_role === "admin";

  if (!isAdmin) {
    const { data: topicRow } = await supabase
      .from("topics")
      .select("sutradhar_id")
      .eq("id", stmt.topic_id)
      .single();

    if (!topicRow || topicRow.sutradhar_id !== userData.user.id) {
      return { data: null, error: "Access denied. Sutradhar or Admin required." };
    }
  }

  const { data: versions, error: versionsError } = await supabase
    .from("statement_versions")
    .select("*")
    .eq("statement_id", statementId)
    .order("created_at", { ascending: false });

  if (versionsError) {
    return { data: null, error: versionsError.message };
  }

  // Fetch editor names
  const editorIds = [...new Set((versions ?? []).map((v) => v.edited_by as string))];
  const editorMap = new Map<string, string>();

  if (editorIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", editorIds);

    for (const p of profiles ?? []) {
      editorMap.set(p.id as string, p.name as string);
    }
  }

  const result: StatementVersion[] = (versions ?? []).map((v) => ({
    id: v.id as string,
    statement_id: v.statement_id as string,
    short_text: v.short_text as string,
    edited_by: v.edited_by as string,
    edit_reason: (v.edit_reason as string | null) ?? null,
    created_at: v.created_at as string,
    editor_name: editorMap.get(v.edited_by as string) ?? null,
  }));

  return { data: result, error: null };
}

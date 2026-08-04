"use server";

import { createClient } from "@/lib/supabase/server";
import { canEditStatement } from "@/lib/types/roles";
import type { TopicStatus, StatementStatus } from "@/lib/types/roles";
import { moderateContributionText } from "@/lib/moderation/content-check";
import { notifySutradharOfContribution } from "@/lib/email/contribution-notify";
import { createNotification } from "@/lib/actions/notifications";

// ---------------------------------------------------------------------------
// Shared return shapes
// ---------------------------------------------------------------------------

export interface Statement {
  id: string;
  topic_id: string;
  author_id: string;
  lens_type_id: number;
  short_text: string;
  source_language: string;
  translated_text: string | null;
  is_auto_translated: boolean;
  is_featured: boolean;
  status: StatementStatus;
  created_at: string;
  updated_at: string;
}

async function notifySutradharNewContribution(
  topicId: string,
  contributorName: string,
  lensTypeId: number,
  shortText: string,
  actorId: string
): Promise<void> {
  const supabase = await createClient();
  const { data: topic } = await supabase
    .from("topics")
    .select("title, slug, sutradhar_id")
    .eq("id", topicId)
    .single();

  if (!topic?.sutradhar_id) return;

  const [{ data: sutradhar }, { data: lens }] = await Promise.all([
    supabase.from("profiles").select("name, email").eq("id", topic.sutradhar_id).single(),
    supabase.from("lens_types").select("name_en").eq("id", lensTypeId).single(),
  ]);

  const lensName = (lens?.name_en as string) || "Lens";

  await createNotification({
    recipientId: topic.sutradhar_id as string,
    type: "contribution_new",
    title: `New contribution on “${topic.title as string}”`,
    body: `${contributorName} · ${lensName}: ${shortText.slice(0, 160)}`,
    href: `/topics/${topic.slug as string}`,
    topicId,
    actorId,
  });

  if (!sutradhar?.email) return;

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "https://anekanta.org";

  await notifySutradharOfContribution({
    sutradharEmail: sutradhar.email as string,
    sutradharName: (sutradhar.name as string) || "Sutradhar",
    contributorName,
    topicTitle: topic.title as string,
    topicSlug: topic.slug as string,
    lensName,
    shortText,
    appUrl,
  });
}

// ---------------------------------------------------------------------------
// submitStatement
// ---------------------------------------------------------------------------

export async function submitStatement(formData: FormData): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to contribute." };
  }

  const topic_id = (formData.get("topic_id") as string | null)?.trim() ?? "";
  const lens_type_id = Number(formData.get("lens_type_id"));
  const short_text = (formData.get("short_text") as string | null)?.trim() ?? "";
  const source_language = (formData.get("source_language") as string | null)?.trim() ?? "en";

  if (!topic_id || !lens_type_id || !short_text) {
    return { data: null, error: "Topic, lens, and statement text are required." };
  }

  if (short_text.length > 500) {
    return { data: null, error: "Statement must be 500 characters or fewer." };
  }

  if (!["en", "bn"].includes(source_language)) {
    return { data: null, error: "Language must be 'en' or 'bn'." };
  }

  // Verify topic is active
  const { data: topicRow, error: topicError } = await supabase
    .from("topics")
    .select("id, status")
    .eq("id", topic_id)
    .single();

  if (topicError || !topicRow) {
    return { data: null, error: "Topic not found." };
  }

  if (topicRow.status !== "active") {
    return { data: null, error: "Contributions are only accepted for active topics." };
  }

  // Check user does not already have a statement for this topic + lens
  const { data: existing } = await supabase
    .from("statements")
    .select("id")
    .eq("topic_id", topic_id)
    .eq("author_id", userData.user.id)
    .eq("lens_type_id", lens_type_id)
    .maybeSingle();

  if (existing) {
    return { data: null, error: "You have already submitted a statement for this lens." };
  }

  const moderation = await moderateContributionText(short_text);
  if (!moderation.passed) {
    return {
      data: null,
      error: moderation.reason ?? "Your contribution did not pass moderation. Please revise and try again.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", userData.user.id)
    .single();

  // Insert statement
  const { data: newStatement, error: insertError } = await supabase
    .from("statements")
    .insert({
      topic_id,
      author_id: userData.user.id,
      lens_type_id,
      short_text,
      source_language,
      status: "visible",
      is_featured: false,
      is_auto_translated: false,
    })
    .select("id")
    .single();

  if (insertError || !newStatement) {
    return { data: null, error: insertError?.message ?? "Failed to save statement." };
  }

  // Record initial version in statement_versions
  await supabase.from("statement_versions").insert({
    statement_id: newStatement.id,
    short_text,
    edited_by: userData.user.id,
  });

  await notifySutradharNewContribution(
    topic_id,
    (profile?.name as string) || "A contributor",
    lens_type_id,
    short_text,
    userData.user.id
  );

  return { data: { id: newStatement.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// editStatement
// ---------------------------------------------------------------------------

export async function editStatement(formData: FormData): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to edit a statement." };
  }

  const statement_id = (formData.get("statement_id") as string | null)?.trim() ?? "";
  const short_text = (formData.get("short_text") as string | null)?.trim() ?? "";

  if (!statement_id || !short_text) {
    return { data: null, error: "Statement ID and text are required." };
  }

  if (short_text.length > 500) {
    return { data: null, error: "Statement must be 500 characters or fewer." };
  }

  const moderation = await moderateContributionText(short_text);
  if (!moderation.passed) {
    return {
      data: null,
      error: moderation.reason ?? "Your contribution did not pass moderation. Please revise and try again.",
    };
  }

  // Fetch the statement to verify ownership and get topic status
  const { data: stmt, error: stmtError } = await supabase
    .from("statements")
    .select("id, author_id, short_text, topic_id")
    .eq("id", statement_id)
    .single();

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  if (stmt.author_id !== userData.user.id) {
    return { data: null, error: "You can only edit your own statements." };
  }

  // Check topic is still active
  const { data: topicRow } = await supabase
    .from("topics")
    .select("status")
    .eq("id", stmt.topic_id)
    .single();

  if (!topicRow || !canEditStatement(topicRow.status as TopicStatus)) {
    return { data: null, error: "Statements can only be edited while the topic is active." };
  }

  // Save previous version before updating
  await supabase.from("statement_versions").insert({
    statement_id: stmt.id,
    short_text: stmt.short_text,
    edited_by: userData.user.id,
  });

  // Update the statement
  const { data: updated, error: updateError } = await supabase
    .from("statements")
    .update({ short_text, translated_text: null, is_auto_translated: false })
    .eq("id", statement_id)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to update statement." };
  }

  return { data: { id: updated.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// getUserStatement — single statement for topic + lens (prefer getUserStatements)
// ---------------------------------------------------------------------------

export async function getUserStatement(
  topicId: string,
  lensTypeId: number
): Promise<{
  data: Statement | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in." };
  }

  const { data, error } = await supabase
    .from("statements")
    .select("*")
    .eq("topic_id", topicId)
    .eq("author_id", userData.user.id)
    .eq("lens_type_id", lensTypeId)
    .neq("status", "deleted")
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Statement | null, error: null };
}

// ---------------------------------------------------------------------------
// getUserStatements — all statements by current user on a topic (multi-lens)
// ---------------------------------------------------------------------------

export async function getUserStatements(topicId: string): Promise<{
  data: Statement[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in." };
  }

  const { data, error } = await supabase
    .from("statements")
    .select("*")
    .eq("topic_id", topicId)
    .eq("author_id", userData.user.id)
    .neq("status", "deleted")
    .order("created_at", { ascending: true });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as Statement[], error: null };
}

// ---------------------------------------------------------------------------
// sutradharEditStatementShortText
// ---------------------------------------------------------------------------

export async function sutradharEditStatementShortText(
  statementId: string,
  shortText: string
): Promise<{ data: { id: string } | null; error: string | null }> {
  const supabase = await createClient();
  const trimmed = shortText.trim();

  if (!trimmed) {
    return { data: null, error: "Short note cannot be empty." };
  }
  if (trimmed.length > 500) {
    return { data: null, error: "Short note must be 500 characters or fewer." };
  }

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const { data: stmt, error: stmtError } = await supabase
    .from("statements")
    .select("id, topic_id, short_text")
    .eq("id", statementId)
    .single();

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  const { data: topicRow } = await supabase
    .from("topics")
    .select("sutradhar_id")
    .eq("id", stmt.topic_id)
    .single();

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  const isAdmin = callerProfile?.global_role === "admin";
  if (!isAdmin && topicRow?.sutradhar_id !== userData.user.id) {
    return { data: null, error: "Only the Sutradhar of this topic can edit statements." };
  }

  await supabase.from("statement_versions").insert({
    statement_id: stmt.id,
    short_text: stmt.short_text,
    edited_by: userData.user.id,
  });

  const { data: updated, error: updateError } = await supabase
    .from("statements")
    .update({ short_text: trimmed, translated_text: null, is_auto_translated: false })
    .eq("id", statementId)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to update statement." };
  }

  await supabase.from("moderation_events").insert({
    topic_id: stmt.topic_id,
    performed_by: userData.user.id,
    target_type: "statement",
    target_id: statementId,
    action: "sutradhar_edit_short_note",
    reason: "Sutradhar edited short note",
  });

  return { data: { id: updated.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// toggleFeatured  (Sutradhar only, on their own topic)
// ---------------------------------------------------------------------------

export async function toggleFeatured(statementId: string): Promise<{
  data: { is_featured: boolean } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  // Fetch statement to get its topic
  const { data: stmt, error: stmtError } = await supabase
    .from("statements")
    .select("id, topic_id, is_featured, author_id")
    .eq("id", statementId)
    .single();

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  // Verify caller is the Sutradhar of that topic
  const { data: topicRow } = await supabase
    .from("topics")
    .select("sutradhar_id, title, slug")
    .eq("id", stmt.topic_id)
    .single();

  if (!topicRow || topicRow.sutradhar_id !== userData.user.id) {
    return { data: null, error: "Only the Sutradhar of this topic can feature statements." };
  }

  const newFeatured = !stmt.is_featured;

  const { error: updateError } = await supabase
    .from("statements")
    .update({ is_featured: newFeatured })
    .eq("id", statementId);

  if (updateError) {
    return { data: null, error: updateError.message };
  }

  // Log moderation event
  await supabase.from("moderation_events").insert({
    topic_id: stmt.topic_id,
    performed_by: userData.user.id,
    target_type: "statement",
    target_id: statementId,
    action: newFeatured ? "feature" : "unfeature",
  });

  if (stmt.author_id) {
    await createNotification({
      recipientId: stmt.author_id as string,
      type: "moderation_action",
      title: newFeatured
        ? `Your contribution was featured on “${topicRow.title as string}”`
        : `Feature removed on “${topicRow.title as string}”`,
      body: newFeatured
        ? "The Sutradhar highlighted your statement."
        : "Your statement is no longer featured.",
      href: `/topics/${topicRow.slug as string}?statement=${statementId}`,
      topicId: stmt.topic_id as string,
      actorId: userData.user.id,
    });
  }

  return { data: { is_featured: newFeatured }, error: null };
}

// ---------------------------------------------------------------------------
// moveStatement  (Sutradhar only)
// ---------------------------------------------------------------------------

export async function moveStatement(
  statementId: string,
  newLensId: number
): Promise<{ data: { id: string } | null; error: string | null }> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const { data: stmt, error: stmtError } = await supabase
    .from("statements")
    .select("id, topic_id, lens_type_id, author_id")
    .eq("id", statementId)
    .single();

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  // Verify caller is the Sutradhar
  const { data: topicRow } = await supabase
    .from("topics")
    .select("sutradhar_id, title, slug")
    .eq("id", stmt.topic_id)
    .single();

  if (!topicRow || topicRow.sutradhar_id !== userData.user.id) {
    return { data: null, error: "Only the Sutradhar of this topic can move statements." };
  }

  const { data: updated, error: updateError } = await supabase
    .from("statements")
    .update({ lens_type_id: newLensId })
    .eq("id", statementId)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to move statement." };
  }

  await supabase.from("moderation_events").insert({
    topic_id: stmt.topic_id,
    performed_by: userData.user.id,
    target_type: "statement",
    target_id: statementId,
    action: "move_lens",
    reason: `Moved from lens ${stmt.lens_type_id} to lens ${newLensId}`,
  });

  if (stmt.author_id) {
    await createNotification({
      recipientId: stmt.author_id as string,
      type: "moderation_action",
      title: `Your contribution was moved on “${topicRow.title as string}”`,
      body: "The Sutradhar relocated your statement to a different lens.",
      href: `/topics/${topicRow.slug as string}?statement=${statementId}`,
      topicId: stmt.topic_id as string,
      actorId: userData.user.id,
    });
  }

  return { data: { id: updated.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// setStatementVisibility  (Sutradhar moderation)
// ---------------------------------------------------------------------------

export async function setStatementVisibility(
  statementId: string,
  visible: boolean,
  reason: string
): Promise<{ data: { id: string } | null; error: string | null }> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const { data: stmt, error: stmtError } = await supabase
    .from("statements")
    .select("id, topic_id, author_id")
    .eq("id", statementId)
    .single();

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  // Verify caller is the Sutradhar
  const { data: topicRow } = await supabase
    .from("topics")
    .select("sutradhar_id, title, slug")
    .eq("id", stmt.topic_id)
    .single();

  if (!topicRow || topicRow.sutradhar_id !== userData.user.id) {
    return { data: null, error: "Only the Sutradhar of this topic can hide or show statements." };
  }

  const newStatus: StatementStatus = visible ? "visible" : "hidden";

  const { data: updated, error: updateError } = await supabase
    .from("statements")
    .update({ status: newStatus })
    .eq("id", statementId)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to update visibility." };
  }

  await supabase.from("moderation_events").insert({
    topic_id: stmt.topic_id,
    performed_by: userData.user.id,
    target_type: "statement",
    target_id: statementId,
    action: visible ? "unhide" : "hide",
    reason,
  });

  if (stmt.author_id) {
    await createNotification({
      recipientId: stmt.author_id as string,
      type: "moderation_action",
      title: visible
        ? `Your contribution is visible again on “${topicRow.title as string}”`
        : `Your contribution was hidden on “${topicRow.title as string}”`,
      body: reason.trim() || undefined,
      href: `/topics/${topicRow.slug as string}`,
      topicId: stmt.topic_id as string,
      actorId: userData.user.id,
    });
  }

  return { data: { id: updated.id as string }, error: null };
}

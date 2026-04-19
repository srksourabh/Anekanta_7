"use server";

import { createClient } from "@/lib/supabase/server";
import type { ContentFormat, Language } from "@/lib/types/roles";

// ---------------------------------------------------------------------------
// Shared return shapes
// ---------------------------------------------------------------------------

export interface Writing {
  id: string;
  topic_id: string;
  author_id: string;
  title: string;
  body_text: string;
  language: Language;
  content_format: ContentFormat;
  allow_publish: boolean;
  allow_translate: boolean;
  created_at: string;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// createWriting
// ---------------------------------------------------------------------------

export async function createWriting(formData: FormData): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to submit a writing." };
  }

  const topic_id = (formData.get("topic_id") as string | null)?.trim() ?? "";
  const title = (formData.get("title") as string | null)?.trim() ?? "";
  const body_text = (formData.get("body_text") as string | null)?.trim() ?? "";
  const language = ((formData.get("language") as string | null)?.trim() ?? "en") as Language;
  const content_format = ((formData.get("content_format") as string | null)?.trim() ?? "rich_text") as ContentFormat;
  const allow_publish = formData.get("allow_publish") === "true";
  const allow_translate = formData.get("allow_translate") === "true";

  if (!topic_id || !title || !body_text) {
    return { data: null, error: "Topic, title, and body text are required." };
  }

  if (!["en", "bn"].includes(language)) {
    return { data: null, error: "Language must be 'en' or 'bn'." };
  }

  if (!["rich_text", "markdown", "pdf"].includes(content_format)) {
    return { data: null, error: "Invalid content format." };
  }

  // Verify topic exists and is active
  const { data: topicRow, error: topicError } = await supabase
    .from("topics")
    .select("id, status")
    .eq("id", topic_id)
    .single();

  if (topicError || !topicRow) {
    return { data: null, error: "Topic not found." };
  }

  if (topicRow.status !== "active") {
    return { data: null, error: "Writings can only be submitted to active topics." };
  }

  const { data: newWriting, error: insertError } = await supabase
    .from("drashta_writings")
    .insert({
      topic_id,
      author_id: userData.user.id,
      title,
      body_text,
      language,
      content_format,
      allow_publish,
      allow_translate,
    })
    .select("id")
    .single();

  if (insertError || !newWriting) {
    return { data: null, error: insertError?.message ?? "Failed to save writing." };
  }

  return { data: { id: newWriting.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// updateWriting
// ---------------------------------------------------------------------------

export async function updateWriting(formData: FormData): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to update a writing." };
  }

  const writing_id = (formData.get("writing_id") as string | null)?.trim() ?? "";
  const title = (formData.get("title") as string | null)?.trim() ?? "";
  const body_text = (formData.get("body_text") as string | null)?.trim() ?? "";
  const allow_publish = formData.get("allow_publish") === "true";
  const allow_translate = formData.get("allow_translate") === "true";

  if (!writing_id || !title || !body_text) {
    return { data: null, error: "Writing ID, title, and body text are required." };
  }

  // Verify ownership
  const { data: existing, error: fetchError } = await supabase
    .from("drashta_writings")
    .select("id, author_id, topic_id")
    .eq("id", writing_id)
    .single();

  if (fetchError || !existing) {
    return { data: null, error: "Writing not found." };
  }

  if (existing.author_id !== userData.user.id) {
    return { data: null, error: "You can only edit your own writings." };
  }

  // Verify topic is still active
  const { data: topicRow } = await supabase
    .from("topics")
    .select("status")
    .eq("id", existing.topic_id)
    .single();

  if (!topicRow || topicRow.status !== "active") {
    return { data: null, error: "Writings can only be edited while the topic is active." };
  }

  const { data: updated, error: updateError } = await supabase
    .from("drashta_writings")
    .update({ title, body_text, allow_publish, allow_translate })
    .eq("id", writing_id)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to update writing." };
  }

  return { data: { id: updated.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// getUserWritings
// ---------------------------------------------------------------------------

export async function getUserWritings(topicId: string): Promise<{
  data: Writing[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in." };
  }

  const { data, error } = await supabase
    .from("drashta_writings")
    .select("*")
    .eq("topic_id", topicId)
    .eq("author_id", userData.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Writing[], error: null };
}

// ---------------------------------------------------------------------------
// getTopicWritings  (public view — only allow_publish ones)
// ---------------------------------------------------------------------------

export async function getTopicWritings(topicId: string): Promise<{
  data: (Writing & { author: { id: string; name: string; profession: string | null } })[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("drashta_writings")
    .select(
      `
      *,
      profiles!drashta_writings_author_id_fkey (
        id,
        name,
        profession
      )
    `
    )
    .eq("topic_id", topicId)
    .eq("allow_publish", true)
    .order("created_at", { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  const writings = (data ?? []).map((row) => {
    const profileData = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    const author = profileData
      ? {
          id: profileData.id as string,
          name: profileData.name as string,
          profession: (profileData.profession as string | null) ?? null,
        }
      : { id: row.author_id as string, name: "Unknown", profession: null };

    const { profiles: _ignored, ...writingFields } = row as typeof row & { profiles: unknown };
    return { ...(writingFields as Writing), author };
  });

  return { data: writings, error: null };
}

// ---------------------------------------------------------------------------
// linkStatementToWriting
// ---------------------------------------------------------------------------

export async function linkStatementToWriting(
  statementId: string,
  writingId: string
): Promise<{ data: { id: string } | null; error: string | null }> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in." };
  }

  // Verify ownership of both statement and writing
  const [{ data: stmt, error: stmtError }, { data: writing, error: writingError }] =
    await Promise.all([
      supabase
        .from("statements")
        .select("id, author_id")
        .eq("id", statementId)
        .single(),
      supabase
        .from("drashta_writings")
        .select("id, author_id")
        .eq("id", writingId)
        .single(),
    ]);

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  if (writingError || !writing) {
    return { data: null, error: "Writing not found." };
  }

  if (stmt.author_id !== userData.user.id || writing.author_id !== userData.user.id) {
    return { data: null, error: "You can only link your own statement to your own writing." };
  }

  const { data: link, error: linkError } = await supabase
    .from("statement_writing_links")
    .insert({ statement_id: statementId, writing_id: writingId })
    .select("id")
    .single();

  if (linkError || !link) {
    return { data: null, error: linkError?.message ?? "Failed to link statement to writing." };
  }

  return { data: { id: link.id as string }, error: null };
}

"use server";

import { createClient } from "@/lib/supabase/server";
import type { ContentFormat, Language } from "@/lib/types/roles";
import { moderateContributionText } from "@/lib/moderation/content-check";
import {
  composePlainText,
  composeSectionsHtml,
  hasSectionContent,
  sectionsFromJson,
  sectionsToJson,
  type DetailPaperSections,
} from "@/lib/writings/detail-paper-sections";
import { notifySutradharOfContribution } from "@/lib/email/contribution-notify";
import { createNotification } from "@/lib/actions/notifications";

// ---------------------------------------------------------------------------
// Shared return shapes
// ---------------------------------------------------------------------------

export interface Writing {
  id: string;
  topic_id: string;
  author_id: string;
  title: string;
  body_text: string;
  translated_body_text: string | null;
  is_auto_translated: boolean;
  language: Language;
  content_format: ContentFormat;
  sections_json?: Record<string, string> | null;
  file_url?: string | null;
  allow_publish: boolean;
  allow_translate: boolean;
  published_status: string;
  created_at: string;
  updated_at: string;
}

export interface DetailPaperPayload {
  topic_id: string;
  lens_type_id: number;
  short_text: string;
  source_language: Language;
  title: string;
  body_text: string;
  translated_body_text?: string | null;
  is_auto_translated?: boolean;
  allow_publish?: boolean;
  allow_translate?: boolean;
  writing_id?: string | null;
  statement_id?: string | null;
  sections?: DetailPaperSections | null;
  content_format?: ContentFormat | "structured" | "docx";
  file_url?: string | null;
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
  const translated_body_text =
    (formData.get("translated_body_text") as string | null)?.trim() || null;
  const language = ((formData.get("language") as string | null)?.trim() ?? "en") as Language;
  const content_format = ((formData.get("content_format") as string | null)?.trim() ?? "rich_text") as ContentFormat;
  const allow_publish = formData.get("allow_publish") === "true";
  const allow_translate = formData.get("allow_translate") === "true";
  const is_auto_translated = formData.get("is_auto_translated") === "true";

  if (!topic_id || !title || !body_text) {
    return { data: null, error: "Topic, title, and body text are required." };
  }

  if (!["en", "bn"].includes(language)) {
    return { data: null, error: "Language must be 'en' or 'bn'." };
  }

  if (!["rich_text", "markdown", "pdf"].includes(content_format)) {
    return { data: null, error: "Invalid content format." };
  }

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
      translated_body_text,
      is_auto_translated,
      language,
      content_format,
      allow_publish,
      allow_translate,
      published_status: allow_publish ? "published" : "none",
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
  const translated_body_text =
    (formData.get("translated_body_text") as string | null)?.trim() || null;
  const allow_publish = formData.get("allow_publish") === "true";
  const allow_translate = formData.get("allow_translate") === "true";
  const is_auto_translated = formData.get("is_auto_translated") === "true";

  if (!writing_id || !title || !body_text) {
    return { data: null, error: "Writing ID, title, and body text are required." };
  }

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
    .update({
      title,
      body_text,
      translated_body_text,
      is_auto_translated,
      allow_publish,
      allow_translate,
      published_status: allow_publish ? "published" : "none",
    })
    .eq("id", writing_id)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to update writing." };
  }

  return { data: { id: updated.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// getWritingById
// ---------------------------------------------------------------------------

export async function getWritingById(writingId: string): Promise<{
  data: Writing | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("drashta_writings")
    .select("*")
    .eq("id", writingId)
    .single();

  if (error || !data) {
    return { data: null, error: error?.message ?? "Writing not found." };
  }

  return { data: data as Writing, error: null };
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
// getUserWritingForTopic — latest writing by current user on a topic
// ---------------------------------------------------------------------------

export async function getUserWritingForTopic(topicId: string): Promise<{
  data: (Writing & { statement_id: string | null }) | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in." };
  }

  const { data: writing, error } = await supabase
    .from("drashta_writings")
    .select("*")
    .eq("topic_id", topicId)
    .eq("author_id", userData.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!writing) {
    return { data: null, error: null };
  }

  const { data: link } = await supabase
    .from("statement_writing_links")
    .select("statement_id")
    .eq("writing_id", writing.id)
    .maybeSingle();

  return {
    data: {
      ...(writing as Writing),
      statement_id: (link?.statement_id as string | null) ?? null,
    },
    error: null,
  };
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

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { profiles, ...writingFields } = row as typeof row & { profiles: unknown };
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

  const { data: existingLink } = await supabase
    .from("statement_writing_links")
    .select("id")
    .eq("statement_id", statementId)
    .eq("writing_id", writingId)
    .maybeSingle();

  if (existingLink) {
    return { data: { id: existingLink.id as string }, error: null };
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

// ---------------------------------------------------------------------------
// saveDetailPaper — upsert statement + writing + link in one flow
// ---------------------------------------------------------------------------

export async function saveDetailPaper(payload: DetailPaperPayload): Promise<{
  data: { statement_id: string; writing_id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to save a Detail Paper." };
  }

  const {
    topic_id,
    lens_type_id,
    short_text,
    source_language,
    title,
    body_text,
    translated_body_text = null,
    is_auto_translated = false,
    allow_publish = false,
    allow_translate = true,
    writing_id = null,
    statement_id = null,
    sections = null,
    content_format = "structured",
    file_url = null,
  } = payload;

  const trimmedNote = short_text.trim();
  const trimmedTitle = title.trim();
  const sectionData = sections ?? sectionsFromJson(null);
  const composedBody =
    file_url && (content_format === "pdf" || content_format === "docx")
      ? `<p><a href="${file_url}" target="_blank" rel="noopener">View uploaded ${content_format.toUpperCase()}</a></p>`
      : composeSectionsHtml(sectionData, source_language === "bn" ? "bn" : "en");
  const trimmedBody = body_text?.trim() || composedBody;

  if (!topic_id || !lens_type_id || !trimmedNote || !trimmedTitle) {
    return {
      data: null,
      error: "Topic, lens, short note, and title are required.",
    };
  }

  if (!file_url && !hasSectionContent(sectionData) && !trimmedBody) {
    return {
      data: null,
      error: "Add section content or upload a document.",
    };
  }

  if (trimmedNote.length > 500) {
    return { data: null, error: "Short note must be 500 characters or fewer." };
  }

  if (!["en", "bn"].includes(source_language)) {
    return { data: null, error: "Language must be 'en' or 'bn'." };
  }

  const { data: topicRow, error: topicError } = await supabase
    .from("topics")
    .select("id, status")
    .eq("id", topic_id)
    .single();

  if (topicError || !topicRow) {
    return { data: null, error: "Topic not found." };
  }

  if (topicRow.status !== "active") {
    return { data: null, error: "Detail Papers can only be saved on active topics." };
  }

  if (allow_publish) {
    const textToModerate = [
      trimmedNote,
      trimmedTitle,
      file_url ? `Uploaded ${content_format} document` : composePlainText(sectionData, source_language === "bn" ? "bn" : "en"),
    ]
      .filter(Boolean)
      .join("\n\n");
    const moderation = await moderateContributionText(textToModerate);
    if (!moderation.passed) {
      return {
        data: null,
        error:
          moderation.reason ??
          "Your Detail Paper did not pass moderation. Please revise and try again.",
      };
    }
  }

  let resolvedStatementId = statement_id;

  if (resolvedStatementId) {
    const { data: existingStmt, error: stmtFetchError } = await supabase
      .from("statements")
      .select("id, author_id, topic_id")
      .eq("id", resolvedStatementId)
      .single();

    if (stmtFetchError || !existingStmt) {
      return { data: null, error: "Statement not found." };
    }

    if (existingStmt.author_id !== userData.user.id) {
      return { data: null, error: "You can only edit your own statement." };
    }

    const { error: stmtUpdateError } = await supabase
      .from("statements")
      .update({
        short_text: trimmedNote,
        translated_text: null,
        is_auto_translated: false,
        lens_type_id,
      })
      .eq("id", resolvedStatementId);

    if (stmtUpdateError) {
      return { data: null, error: stmtUpdateError.message };
    }

    await supabase.from("statement_versions").insert({
      statement_id: resolvedStatementId,
      short_text: trimmedNote,
      edited_by: userData.user.id,
    });
  } else {
    const { data: existingForLens } = await supabase
      .from("statements")
      .select("id")
      .eq("topic_id", topic_id)
      .eq("author_id", userData.user.id)
      .eq("lens_type_id", lens_type_id)
      .maybeSingle();

    if (existingForLens) {
      resolvedStatementId = existingForLens.id as string;

      const { error: stmtUpdateError } = await supabase
        .from("statements")
        .update({
          short_text: trimmedNote,
          translated_text: null,
          is_auto_translated: false,
        })
        .eq("id", resolvedStatementId);

      if (stmtUpdateError) {
        return { data: null, error: stmtUpdateError.message };
      }

      await supabase.from("statement_versions").insert({
        statement_id: resolvedStatementId,
        short_text: trimmedNote,
        edited_by: userData.user.id,
      });
    } else {
      const { data: newStatement, error: insertStmtError } = await supabase
        .from("statements")
        .insert({
          topic_id,
          author_id: userData.user.id,
          lens_type_id,
          short_text: trimmedNote,
          source_language,
          status: "visible",
          is_featured: false,
          is_auto_translated: false,
        })
        .select("id")
        .single();

      if (insertStmtError || !newStatement) {
        return {
          data: null,
          error: insertStmtError?.message ?? "Failed to save statement.",
        };
      }

      resolvedStatementId = newStatement.id as string;

      await supabase.from("statement_versions").insert({
        statement_id: resolvedStatementId,
        short_text: trimmedNote,
        edited_by: userData.user.id,
      });
    }
  }

  let resolvedWritingId = writing_id;

  const writingFields = {
    title: trimmedTitle,
    body_text: trimmedBody,
    translated_body_text: translated_body_text?.trim() || null,
    is_auto_translated,
    language: source_language,
    content_format: file_url ? content_format : "structured",
    sections_json: sectionsToJson(sectionData),
    file_url: file_url?.trim() || null,
    allow_publish,
    allow_translate,
    published_status: allow_publish ? "published" : "none",
  };

  if (resolvedWritingId) {
    const { data: existingWriting, error: writingFetchError } = await supabase
      .from("drashta_writings")
      .select("id, author_id")
      .eq("id", resolvedWritingId)
      .single();

    if (writingFetchError || !existingWriting) {
      return { data: null, error: "Writing not found." };
    }

    if (existingWriting.author_id !== userData.user.id) {
      return { data: null, error: "You can only edit your own writings." };
    }

    const { error: writingUpdateError } = await supabase
      .from("drashta_writings")
      .update(writingFields)
      .eq("id", resolvedWritingId);

    if (writingUpdateError) {
      return { data: null, error: writingUpdateError.message };
    }
  } else {
    const { data: newWriting, error: insertWritingError } = await supabase
      .from("drashta_writings")
      .insert({
        topic_id,
        author_id: userData.user.id,
        ...writingFields,
      })
      .select("id")
      .single();

    if (insertWritingError || !newWriting) {
      return {
        data: null,
        error: insertWritingError?.message ?? "Failed to save Detail Paper.",
      };
    }

    resolvedWritingId = newWriting.id as string;
  }

  const linkResult = await linkStatementToWriting(
    resolvedStatementId!,
    resolvedWritingId!
  );

  if (linkResult.error) {
    return { data: null, error: linkResult.error };
  }

  if (allow_publish) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", userData.user.id)
      .single();

    const { data: topicMeta } = await supabase
      .from("topics")
      .select("title, slug, sutradhar_id")
      .eq("id", topic_id)
      .single();

    const { data: lensRow } = await supabase
      .from("lens_types")
      .select("name_en")
      .eq("id", lens_type_id)
      .single();

    if (topicMeta?.sutradhar_id) {
      const { data: sutradhar } = await supabase
        .from("profiles")
        .select("name, email")
        .eq("id", topicMeta.sutradhar_id)
        .single();

      await createNotification({
        recipientId: topicMeta.sutradhar_id as string,
        type: "contribution_new",
        title: `New Detail Paper on “${topicMeta.title as string}”`,
        body: `${(profile?.name as string) || "A contributor"} · ${(lensRow?.name_en as string) || "Lens"}: ${trimmedNote.slice(0, 160)}`,
        href: `/topics/${topicMeta.slug as string}`,
        topicId: topic_id,
        actorId: userData.user.id,
      });

      if (sutradhar?.email) {
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "https://anekanta.org";
        await notifySutradharOfContribution({
          sutradharEmail: sutradhar.email as string,
          sutradharName: (sutradhar.name as string) || "Sutradhar",
          contributorName: (profile?.name as string) || "A contributor",
          topicTitle: topicMeta.title as string,
          topicSlug: topicMeta.slug as string,
          lensName: (lensRow?.name_en as string) || "Lens",
          shortText: trimmedNote,
          appUrl,
        });
      }
    }
  }

  return {
    data: {
      statement_id: resolvedStatementId!,
      writing_id: resolvedWritingId!,
    },
    error: null,
  };
}

// ---------------------------------------------------------------------------
// uploadWritingAsset — image upload for TipTap editor
// ---------------------------------------------------------------------------

export async function uploadWritingAsset(formData: FormData): Promise<{
  data: { url: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to upload images." };
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return { data: null, error: "No file provided." };
  }

  const allowed = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
  ];
  if (!allowed.includes(file.type)) {
    return {
      data: null,
      error: "Allowed: JPEG, PNG, GIF, WebP, PDF, or DOCX.",
    };
  }

  const maxSize =
    file.type.startsWith("image/") ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return {
      data: null,
      error: file.type.startsWith("image/")
        ? "Image must be 5MB or smaller."
        : "Document must be 10MB or smaller.",
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${userData.user.id}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("writing-assets")
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { data: null, error: uploadError.message };
  }

  const { data: publicUrl } = supabase.storage
    .from("writing-assets")
    .getPublicUrl(path);

  return { data: { url: publicUrl.publicUrl }, error: null };
}

// ---------------------------------------------------------------------------
// getWritingForStatement
// ---------------------------------------------------------------------------

export async function getWritingForStatement(statementId: string): Promise<{
  data: Writing | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: link } = await supabase
    .from("statement_writing_links")
    .select("writing_id")
    .eq("statement_id", statementId)
    .maybeSingle();

  if (!link?.writing_id) {
    return { data: null, error: null };
  }

  return getWritingById(link.writing_id as string);
}

// ---------------------------------------------------------------------------
// sutradharEditWriting — Sutradhar may curate linked Detail Paper body
// ---------------------------------------------------------------------------

export async function sutradharEditWriting(payload: {
  writingId: string;
  title: string;
  sections: DetailPaperSections;
}): Promise<{ data: { id: string } | null; error: string | null }> {
  const supabase = await createClient();
  const trimmedTitle = payload.title.trim();
  const sectionData = payload.sections;
  const { data: existingWriting } = await supabase
    .from("drashta_writings")
    .select("language")
    .eq("id", payload.writingId)
    .single();
  const labelLocale = existingWriting?.language === "bn" ? "bn" : "en";
  const composedBody = composeSectionsHtml(sectionData, labelLocale);

  if (!trimmedTitle) {
    return { data: null, error: "Title is required." };
  }
  if (!hasSectionContent(sectionData)) {
    return { data: null, error: "At least one section must have content." };
  }

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const { data: writing, error: writingError } = await supabase
    .from("drashta_writings")
    .select("id, topic_id, author_id")
    .eq("id", payload.writingId)
    .single();

  if (writingError || !writing) {
    return { data: null, error: "Writing not found." };
  }

  const { data: topicRow } = await supabase
    .from("topics")
    .select("sutradhar_id")
    .eq("id", writing.topic_id)
    .single();

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  const isAdmin = callerProfile?.global_role === "admin";
  if (!isAdmin && topicRow?.sutradhar_id !== userData.user.id) {
    return { data: null, error: "Only the Sutradhar of this topic can edit writings." };
  }

  const { data: updated, error: updateError } = await supabase
    .from("drashta_writings")
    .update({
      title: trimmedTitle,
      body_text: composedBody,
      sections_json: sectionsToJson(sectionData),
      content_format: "structured",
    })
    .eq("id", payload.writingId)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to update writing." };
  }

  await supabase.from("moderation_events").insert({
    topic_id: writing.topic_id,
    performed_by: userData.user.id,
    target_type: "writing",
    target_id: payload.writingId,
    action: "sutradhar_edit_detail_paper",
    reason: "Sutradhar edited Detail Paper",
  });

  return { data: { id: updated.id as string }, error: null };
}

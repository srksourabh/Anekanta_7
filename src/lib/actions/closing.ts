"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { isTopicInClosing } from "@/lib/topics/lifecycle";
import type { TopicStatus } from "@/lib/types/roles";
import {
  buildCitationIndex,
  buildComprehensiveDocument,
  type Citation,
  type ClosingSourcePayload,
} from "@/lib/topics/comprehensive-document";
import { notifyTopicContributors } from "@/lib/actions/notifications";

export interface TopicDocument {
  id: string;
  topic_id: string;
  closing_narrative: string | null;
  ai_document: string | null;
  citations: Citation[];
  is_ai_generated: boolean;
  is_published: boolean;
  published_at: string | null;
  generated_at: string | null;
  created_at: string;
  updated_at: string;
}

async function assertTopicSutradhar(
  topicId: string
): Promise<
  | {
      ok: true;
      userId: string;
      topic: {
        id: string;
        title: string;
        slug: string;
        central_question: string;
        description: string | null;
        framing_note: string | null;
        status: TopicStatus;
        end_date: string | null;
        sutradhar_id: string | null;
      };
      isAdmin: boolean;
    }
  | { ok: false; error: string }
> {
  const supabase = await createClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  if (!profile) {
    return { ok: false, error: "Profile not found." };
  }

  const isAdmin = profile.global_role === "admin";

  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select(
      "id, title, slug, central_question, framing_note, description, status, end_date, sutradhar_id"
    )
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    return { ok: false, error: topicError?.message ?? "Topic not found." };
  }

  if (!isAdmin && topic.sutradhar_id !== userData.user.id) {
    return { ok: false, error: "Only the topic Sutradhar can manage closing documents." };
  }

  return {
    ok: true,
    userId: userData.user.id,
    topic: {
      ...topic,
      status: topic.status as TopicStatus,
    },
    isAdmin,
  };
}

async function loadClosingSource(
  topicId: string,
  slug: string
): Promise<{ data: ClosingSourcePayload | null; error: string | null }> {
  const supabase = await createClient();

  const { data: lensRows, error: lensError } = await supabase
    .from("lens_types")
    .select("id, name_en, display_order")
    .order("display_order", { ascending: true });

  if (lensError) {
    return { data: null, error: lensError.message };
  }

  const { data: statementRows, error: stmtError } = await supabase
    .from("statements")
    .select(
      `
      id,
      lens_type_id,
      short_text,
      is_featured,
      author_id,
      profiles!statements_author_id_fkey ( id, name ),
      statement_writing_links (
        writing_id,
        drashta_writings ( id, title, author_id )
      )
    `
    )
    .eq("topic_id", topicId)
    .eq("status", "visible");

  if (stmtError) {
    return { data: null, error: stmtError.message };
  }

  const statements = (statementRows ?? []).map((row) => {
    const profileData = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    const links = Array.isArray(row.statement_writing_links)
      ? row.statement_writing_links
      : row.statement_writing_links
        ? [row.statement_writing_links]
        : [];
    const firstLink = links[0] as
      | {
          writing_id: string;
          drashta_writings:
            | { id: string; title: string; author_id: string }
            | { id: string; title: string; author_id: string }[]
            | null;
        }
      | undefined;

    let writing: ClosingSourcePayload["statements"][number]["writing"] = null;
    if (firstLink) {
      const writingRow = Array.isArray(firstLink.drashta_writings)
        ? firstLink.drashta_writings[0]
        : firstLink.drashta_writings;
      if (writingRow) {
        writing = {
          id: writingRow.id,
          title: writingRow.title,
          authorId: writingRow.author_id,
          url: `/topics/${slug}/repository/${writingRow.author_id}/${writingRow.id}`,
        };
      }
    }

    return {
      id: row.id as string,
      lensTypeId: row.lens_type_id as number,
      shortText: row.short_text as string,
      isFeatured: row.is_featured as boolean,
      authorName: (profileData?.name as string | undefined) ?? "Unknown",
      authorId: row.author_id as string,
      writing,
    };
  });

  return {
    data: {
      lenses: (lensRows ?? []).map((l) => ({
        id: l.id as number,
        name: l.name_en as string,
      })),
      statements,
    },
    error: null,
  };
}

async function generateAiNarrative(
  prompt: string
): Promise<{ text: string | null; error: string | null }> {
  const apiKey =
    process.env.GOOGLE_AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_TRANSLATE_API_KEY;

  if (!apiKey) {
    return {
      text: null,
      error:
        "AI generation is not configured. Set GOOGLE_AI_API_KEY (or GEMINI_API_KEY) to enable.",
    };
  }

  const model = process.env.GOOGLE_AI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 4096,
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    return {
      text: null,
      error: `AI API error (${response.status}): ${detail.slice(0, 240)}`,
    };
  }

  const json = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };

  const text = json.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!text) {
    return { text: null, error: "AI returned an empty response." };
  }

  return { text, error: null };
}

function parseCitations(raw: unknown): Citation[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (c): c is Citation =>
      typeof c === "object" &&
      c !== null &&
      typeof (c as Citation).key === "string" &&
      typeof (c as Citation).label === "string"
  );
}

export async function getTopicDocument(topicId: string): Promise<{
  data: TopicDocument | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("topic_documents")
    .select("*")
    .eq("topic_id", topicId)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: null };
  }

  return {
    data: {
      id: data.id as string,
      topic_id: data.topic_id as string,
      closing_narrative: (data.closing_narrative as string | null) ?? null,
      ai_document: (data.ai_document as string | null) ?? null,
      citations: parseCitations(data.citations),
      is_ai_generated: Boolean(data.is_ai_generated),
      is_published: Boolean(data.is_published),
      published_at: (data.published_at as string | null) ?? null,
      generated_at: (data.generated_at as string | null) ?? null,
      created_at: data.created_at as string,
      updated_at: data.updated_at as string,
    },
    error: null,
  };
}

export async function getPublishedTopicDocumentBySlug(slug: string): Promise<{
  data: { document: TopicDocument; topicTitle: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, title, status")
    .eq("slug", slug)
    .single();

  if (topicError || !topic) {
    return { data: null, error: topicError?.message ?? "Topic not found." };
  }

  if (topic.status !== "archived") {
    return { data: null, error: null };
  }

  const docResult = await getTopicDocument(topic.id as string);
  if (docResult.error) {
    return { data: null, error: docResult.error };
  }

  if (!docResult.data?.is_published || !docResult.data.ai_document) {
    return { data: null, error: null };
  }

  return {
    data: { document: docResult.data, topicTitle: topic.title as string },
    error: null,
  };
}

export async function saveClosingNarrative(
  topicId: string,
  narrative: string
): Promise<{ data: { id: string } | null; error: string | null }> {
  const gate = await assertTopicSutradhar(topicId);
  if (!gate.ok) return { data: null, error: gate.error };

  if (!isTopicInClosing(gate.topic)) {
    return {
      data: null,
      error:
        "Closing narrative is available after the topic expiry date (or once the topic is mature).",
    };
  }

  const supabase = await createClient();
  const trimmed = narrative.trim();

  const { data: existing } = await supabase
    .from("topic_documents")
    .select("id")
    .eq("topic_id", topicId)
    .maybeSingle();

  if (existing) {
    const { data: updated, error } = await supabase
      .from("topic_documents")
      .update({ closing_narrative: trimmed || null })
      .eq("id", existing.id)
      .select("id")
      .single();

    if (error || !updated) {
      return { data: null, error: error?.message ?? "Failed to save narrative." };
    }

    revalidatePath(`/sutradhar/${topicId}/closing`);
    return { data: { id: updated.id as string }, error: null };
  }

  const { data: inserted, error } = await supabase
    .from("topic_documents")
    .insert({
      topic_id: topicId,
      closing_narrative: trimmed || null,
      created_by: gate.userId,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { data: null, error: error?.message ?? "Failed to create document row." };
  }

  revalidatePath(`/sutradhar/${topicId}/closing`);
  return { data: { id: inserted.id as string }, error: null };
}

export async function generateComprehensiveDocument(topicId: string): Promise<{
  data: { id: string; is_ai_generated: boolean } | null;
  error: string | null;
}> {
  const gate = await assertTopicSutradhar(topicId);
  if (!gate.ok) return { data: null, error: gate.error };

  if (!isTopicInClosing(gate.topic)) {
    return {
      data: null,
      error: "Generate the comprehensive document after the topic has expired.",
    };
  }

  const sourceResult = await loadClosingSource(topicId, gate.topic.slug);
  if (sourceResult.error || !sourceResult.data) {
    return { data: null, error: sourceResult.error ?? "Failed to load topic content." };
  }

  const supabase = await createClient();
  const { data: docRow } = await supabase
    .from("topic_documents")
    .select("id, closing_narrative")
    .eq("topic_id", topicId)
    .maybeSingle();

  const narrative = (docRow?.closing_narrative as string | null) ?? "";
  if (!narrative.trim()) {
    return {
      data: null,
      error: "Save your closing narrative (comments and paragraphs) before generating.",
    };
  }

  const citations = buildCitationIndex(sourceResult.data, gate.topic.slug);

  const citationLines = citations
    .map((c) => `${c.key}: ${c.label}${c.url ? ` (${c.url})` : ""}`)
    .join("\n");

  const featuredLines = sourceResult.data.statements
    .filter((s) => s.isFeatured)
    .map((s) => `- ${s.authorName}: ${s.shortText}`)
    .join("\n");

  const aiPrompt = `You are helping produce an Anekanta comprehensive document.
Write a reflective overview (4–8 short paragraphs in HTML using <p> tags only) that:
- Maps tensions and resonances across the seven lenses without declaring a winner
- Incorporates the Sutradhar's closing narrative themes
- Highlights featured ("diamond") statements where relevant
- Cites claims using the footnote keys exactly as provided (e.g. [S1], [W2])

Topic: ${gate.topic.title}
Central question: ${gate.topic.central_question}
Sutradhar narrative:
${narrative}

Featured statements:
${featuredLines || "(none)"}

Citation keys:
${citationLines}

Return HTML paragraphs only. Do not invent citation keys.`;

  const aiResult = await generateAiNarrative(aiPrompt);
  const aiOverview = aiResult.text;
  const isAiGenerated = Boolean(aiOverview);

  const finalHtml = buildComprehensiveDocument({
    title: gate.topic.title,
    centralQuestion: gate.topic.central_question,
    description: gate.topic.description ?? null,
    framingNote: gate.topic.framing_note,
    closingNarrative: narrative,
    source: sourceResult.data,
    citations,
    aiOverview: aiOverview ?? null,
  });

  const payload = {
    closing_narrative: narrative,
    ai_document: finalHtml,
    citations,
    is_ai_generated: isAiGenerated,
    generated_at: new Date().toISOString(),
  };

  let resultId: string;

  if (docRow) {
    const { data: updated, error } = await supabase
      .from("topic_documents")
      .update(payload)
      .eq("id", docRow.id)
      .select("id")
      .single();

    if (error || !updated) {
      return { data: null, error: error?.message ?? "Failed to save document." };
    }
    resultId = updated.id as string;
  } else {
    const { data: inserted, error } = await supabase
      .from("topic_documents")
      .insert({
        topic_id: topicId,
        created_by: gate.userId,
        ...payload,
      })
      .select("id")
      .single();

    if (error || !inserted) {
      return { data: null, error: error?.message ?? "Failed to create document." };
    }
    resultId = inserted.id as string;
  }

  // Ensure mature once closing work begins
  if (gate.topic.status === "active") {
    await supabase.from("topics").update({ status: "mature" }).eq("id", topicId);
  }

  revalidatePath(`/sutradhar/${topicId}/closing`);
  revalidatePath(`/sutradhar/dashboard`);

  if (aiResult.error && !isAiGenerated) {
    return {
      data: { id: resultId, is_ai_generated: false },
      error: `${aiResult.error} A structured document with citations was saved without AI overview.`,
    };
  }

  return { data: { id: resultId, is_ai_generated: isAiGenerated }, error: null };
}

export async function publishClosingArchive(topicId: string): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const gate = await assertTopicSutradhar(topicId);
  if (!gate.ok) return { data: null, error: gate.error };

  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("topic_documents")
    .select("id, ai_document, closing_narrative")
    .eq("topic_id", topicId)
    .maybeSingle();

  if (!doc?.ai_document) {
    return {
      data: null,
      error: "Generate the comprehensive document before publishing to the archive.",
    };
  }

  if (!doc.closing_narrative?.trim()) {
    return { data: null, error: "Closing narrative is required before publishing." };
  }

  const { data: synthesis } = await supabase
    .from("topic_summaries")
    .select("id, content, is_published")
    .eq("topic_id", topicId)
    .maybeSingle();

  if (!synthesis) {
    return {
      data: null,
      error: "Write and save your Sutradhar synthesis before publishing to the archive.",
    };
  }

  const now = new Date().toISOString();

  const { error: docError } = await supabase
    .from("topic_documents")
    .update({ is_published: true, published_at: now })
    .eq("id", doc.id);

  if (docError) {
    return { data: null, error: docError.message };
  }

  if (!synthesis.is_published) {
    const { error: synthError } = await supabase
      .from("topic_summaries")
      .update({ is_published: true, published_at: now })
      .eq("id", synthesis.id);

    if (synthError) {
      return { data: null, error: synthError.message };
    }
  }

  const { error: topicError } = await supabase
    .from("topics")
    .update({ status: "archived" })
    .eq("id", topicId);

  if (topicError) {
    return { data: null, error: topicError.message };
  }

  await notifyTopicContributors({
    topicId,
    type: "analysis_ready",
    title: `Analysis archived: “${gate.topic.title}”`,
    body: "The closing analysis and synthesis are now in the public archive.",
    href: `/topics/${gate.topic.slug}`,
    actorId: gate.userId,
  });

  revalidatePath(`/sutradhar/${topicId}/closing`);
  revalidatePath(`/sutradhar/${topicId}/synthesis`);
  revalidatePath(`/sutradhar/dashboard`);
  revalidatePath(`/topics/${gate.topic.slug}`);
  revalidatePath("/");
  revalidatePath("/topics");

  return { data: { id: topicId }, error: null };
}

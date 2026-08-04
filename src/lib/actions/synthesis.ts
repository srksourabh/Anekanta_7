"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { notifyTopicContributors } from "@/lib/actions/notifications";

// ---------------------------------------------------------------------------
// Shared return shapes
// ---------------------------------------------------------------------------

export interface Synthesis {
  id: string;
  topic_id: string;
  content: string;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// getTopicSynthesis
// ---------------------------------------------------------------------------

export async function getTopicSynthesis(topicId: string): Promise<{
  data: Synthesis | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("topic_summaries")
    .select("*")
    .eq("topic_id", topicId)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: null };
  }

  // DB stores content as jsonb — extract the text string
  const contentRaw = data.content;
  const contentStr = typeof contentRaw === "string"
    ? contentRaw
    : JSON.stringify(contentRaw);

  return {
    data: { ...data, content: contentStr } as Synthesis,
    error: null,
  };
}

// ---------------------------------------------------------------------------
// saveSynthesis
// ---------------------------------------------------------------------------

export async function saveSynthesis(formData: FormData): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const topic_id = (formData.get("topic_id") as string | null)?.trim() ?? "";
  const content = (formData.get("content") as string | null)?.trim() ?? "";
  const is_published = formData.get("is_published") === "true";

  if (!topic_id || !content) {
    return { data: null, error: "Topic ID and content are required." };
  }

  // Verify caller is the Sutradhar of this topic or admin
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
      .eq("id", topic_id)
      .single();

    if (!topicRow || topicRow.sutradhar_id !== userData.user.id) {
      return { data: null, error: "Only the Sutradhar of this topic can save the synthesis." };
    }
  }

  // Upsert — one synthesis per topic
  const { data: existing } = await supabase
    .from("topic_summaries")
    .select("id")
    .eq("topic_id", topic_id)
    .maybeSingle();

  let resultId: string;

  // DB stores content as jsonb — wrap the plain text string
  const contentJson = JSON.stringify(content);

  if (existing) {
    const updatePayload: Record<string, unknown> = { content: contentJson };
    if (is_published) {
      updatePayload.is_published = true;
      updatePayload.published_at = new Date().toISOString();
    }

    const { data: updated, error: updateError } = await supabase
      .from("topic_summaries")
      .update(updatePayload)
      .eq("id", existing.id)
      .select("id")
      .single();

    if (updateError || !updated) {
      return { data: null, error: updateError?.message ?? "Failed to save synthesis." };
    }

    resultId = updated.id as string;
  } else {
    const insertPayload: Record<string, unknown> = {
      topic_id,
      content: contentJson,
      created_by: userData.user.id,
      is_published,
    };

    if (is_published) {
      insertPayload.published_at = new Date().toISOString();
    }

    const { data: inserted, error: insertError } = await supabase
      .from("topic_summaries")
      .insert(insertPayload)
      .select("id")
      .single();

    if (insertError || !inserted) {
      return { data: null, error: insertError?.message ?? "Failed to create synthesis." };
    }

    resultId = inserted.id as string;
  }

  revalidatePath(`/sutradhar/${topic_id}/synthesis`);

  return { data: { id: resultId }, error: null };
}

// ---------------------------------------------------------------------------
// publishSynthesis
// ---------------------------------------------------------------------------

export async function publishSynthesis(topicId: string): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  // Verify caller is the Sutradhar or admin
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
      return { data: null, error: "Only the Sutradhar of this topic can publish the synthesis." };
    }
  }

  const { data: existing, error: fetchError } = await supabase
    .from("topic_summaries")
    .select("id")
    .eq("topic_id", topicId)
    .maybeSingle();

  if (fetchError) {
    return { data: null, error: fetchError.message };
  }

  if (!existing) {
    return { data: null, error: "No synthesis found. Save a draft first." };
  }

  const { data: updated, error: updateError } = await supabase
    .from("topic_summaries")
    .update({ is_published: true, published_at: new Date().toISOString() })
    .eq("id", existing.id)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to publish synthesis." };
  }

  const { data: topicMeta } = await supabase
    .from("topics")
    .select("title, slug")
    .eq("id", topicId)
    .single();

  if (topicMeta) {
    await notifyTopicContributors({
      topicId,
      type: "synthesis_published",
      title: `Synthesis published for “${topicMeta.title as string}”`,
      body: "The Sutradhar has published the multi-lens synthesis.",
      href: `/topics/${topicMeta.slug as string}`,
      actorId: userData.user.id,
    });
  }

  revalidatePath(`/sutradhar/${topicId}/synthesis`);

  return { data: { id: updated.id as string }, error: null };
}

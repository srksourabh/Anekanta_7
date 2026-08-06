"use server";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { LensType } from "@/lib/types/lenses";
import type { TopicStatus } from "@/lib/types/roles";
import { generateSlug } from "@/lib/actions/slug";
import { revalidatePath } from "next/cache";
import {
  canViewerAccessTopic,
  isTopicPubliclyListed,
} from "@/lib/topics/lifecycle";
import {
  createNotification,
  notifyAdmins,
} from "@/lib/actions/notifications";
import { getSessionProfile } from "@/lib/auth/session";

// ---------------------------------------------------------------------------
// Shared return shapes
// ---------------------------------------------------------------------------

export interface Topic {
  id: string;
  title: string;
  slug: string;
  central_question: string;
  description: string | null;
  framing_note: string | null;
  status: TopicStatus;
  sutradhar_id: string | null;
  proposed_by_user_id: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  name: string;
  profession: string | null;
}

export interface StatementSummary {
  id: string;
  short_text: string;
  source_language: string;
  translated_text: string | null;
  is_featured: boolean;
  author: { id: string; name: string; profession: string | null };
  writing_id: string | null;
}

export interface LensWithStatements {
  lens: LensType;
  statements: StatementSummary[];
  contributorCount: number;
}

export interface TopicWithDetails {
  topic: Topic;
  sutradhar: Profile | null;
  lenses: LensWithStatements[];
  totalContributors: number;
}

// ---------------------------------------------------------------------------
// getActiveTopics
// ---------------------------------------------------------------------------

export async function getActiveTopics(): Promise<{
  data: (Topic & { contributorCount: number })[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("topics")
    .select(
      `
      *,
      topic_roles(count)
    `
    )
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  const topics = (data ?? [])
    .map((row) => {
      // topic_roles is returned as an array with one aggregated count object
      const countRow = Array.isArray(row.topic_roles) ? row.topic_roles[0] : null;
      const contributorCount =
        countRow && typeof countRow === "object" && "count" in countRow
          ? Number(countRow.count)
          : 0;

      const { topic_roles: _ignored, ...topicFields } = row as typeof row & {
        topic_roles: unknown;
      };

      return { ...(topicFields as Topic), contributorCount };
    })
    .filter((topic) => isTopicPubliclyListed(topic));

  return { data: topics, error: null };
}

// ---------------------------------------------------------------------------
// getArchivedTopics
// ---------------------------------------------------------------------------

export async function getArchivedTopics(): Promise<{
  data: Topic[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("topics")
    .select("*")
    .eq("status", "archived")
    .order("end_date", { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Topic[], error: null };
}

// ---------------------------------------------------------------------------
// getTopicBySlug
// ---------------------------------------------------------------------------

async function fetchTopicBySlug(slug: string): Promise<{
  data: TopicWithDetails | null;
  error: string | null;
}> {
  const supabase = await createClient();

  // 1. Fetch the topic row
  const { data: topicRow, error: topicError } = await supabase
    .from("topics")
    .select("*")
    .eq("slug", slug)
    .single();

  if (topicError || !topicRow) {
    return { data: null, error: topicError?.message ?? "Topic not found" };
  }

  const topic = topicRow as Topic;

  const { userId, profile } = await getSessionProfile();
  const isAdmin = profile?.global_role === "admin";

  if (
    !canViewerAccessTopic(topic, {
      userId,
      isAdmin,
    })
  ) {
    return { data: null, error: "This topic is in private closing and is only visible to its Sutradhar." };
  }

  // 2–4. Parallelize independent reads (sutradhar, lenses, statements)
  const [sutradharResult, lensResult, stmtResult] = await Promise.all([
    topic.sutradhar_id
      ? supabase
          .from("profiles")
          .select("id, name, profession")
          .eq("id", topic.sutradhar_id)
          .single()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("lens_types")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("statements")
      .select(
        `
      id,
      lens_type_id,
      short_text,
      source_language,
      translated_text,
      is_featured,
      author_id,
      profiles!statements_author_id_fkey (
        id,
        name,
        profession
      ),
      statement_writing_links (
        writing_id
      )
    `
      )
      .eq("topic_id", topic.id)
      .eq("status", "visible"),
  ]);

  let sutradhar: Profile | null = null;
  if (sutradharResult.data) {
    sutradhar = sutradharResult.data as Profile;
  }

  if (lensResult.error) {
    return { data: null, error: lensResult.error.message };
  }

  const allLenses = (lensResult.data ?? []) as LensType[];

  if (stmtResult.error) {
    return { data: null, error: stmtResult.error.message };
  }

  const statementRows = stmtResult.data;

  // 5. Group statements by lens and build response shape
  const statementsByLens = new Map<number, StatementSummary[]>();

  for (const row of statementRows ?? []) {
    const profileData = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;

    const author: Profile = profileData
      ? {
          id: profileData.id as string,
          name: profileData.name as string,
          profession: (profileData.profession as string | null) ?? null,
        }
      : { id: row.author_id as string, name: "Unknown", profession: null };

    const links = Array.isArray(row.statement_writing_links)
      ? row.statement_writing_links
      : row.statement_writing_links
        ? [row.statement_writing_links]
        : [];
    const writingId =
      links.length > 0 ? ((links[0] as { writing_id: string }).writing_id ?? null) : null;

    const statement: StatementSummary = {
      id: row.id as string,
      short_text: row.short_text as string,
      source_language: row.source_language as string,
      translated_text: (row.translated_text as string | null) ?? null,
      is_featured: row.is_featured as boolean,
      author,
      writing_id: writingId,
    };

    const lensId = row.lens_type_id as number;
    const existing = statementsByLens.get(lensId) ?? [];
    statementsByLens.set(lensId, [...existing, statement]);
  }

  // 6. Build per-lens objects (include all 7 lenses even if empty)
  const lenses: LensWithStatements[] = allLenses.map((lens) => {
    const statements = statementsByLens.get(lens.id) ?? [];
    return {
      lens,
      statements,
      contributorCount: statements.length,
    };
  });

  // 7. Count unique contributors across all lenses
  const uniqueAuthorIds = new Set<string>();
  for (const lensGroup of lenses) {
    for (const stmt of lensGroup.statements) {
      uniqueAuthorIds.add(stmt.author.id);
    }
  }

  return {
    data: {
      topic,
      sutradhar,
      lenses,
      totalContributors: uniqueAuthorIds.size,
    },
    error: null,
  };
}

/** Dedupes metadata + page calls within the same request. */
export async function getTopicBySlug(slug: string): Promise<{
  data: TopicWithDetails | null;
  error: string | null;
}> {
  return getTopicBySlugCached(slug);
}

const getTopicBySlugCached = cache(fetchTopicBySlug);

// ---------------------------------------------------------------------------
// getLensTypes
// ---------------------------------------------------------------------------

export async function getLensTypes(): Promise<{
  data: LensType[] | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lens_types")
    .select("*")
    .order("display_order", { ascending: true });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as LensType[], error: null };
}

// ---------------------------------------------------------------------------
// submitTopicProposal
// ---------------------------------------------------------------------------

export async function lookupProfileByEmail(email: string): Promise<{
  data: { id: string; name: string; email: string } | null;
  error: string | null;
}> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes("@")) {
    return { data: null, error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { data: null, error: "You must be signed in." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, email")
    .ilike("email", trimmed)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  if (!data) {
    return {
      data: null,
      error: "No Anekanta member found with that email.",
    };
  }

  return {
    data: {
      id: data.id as string,
      name: (data.name as string) || "Member",
      email: data.email as string,
    },
    error: null,
  };
}

export async function submitTopicProposal(formData: FormData): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to propose a topic." };
  }

  const title = (formData.get("title") as string | null)?.trim() ?? "";
  const central_question =
    (formData.get("central_question") as string | null)?.trim() ?? "";
  const description =
    (formData.get("description") as string | null)?.trim() ?? "";
  const topic_synthesis =
    (formData.get("topic_synthesis") as string | null)?.trim() ?? "";
  const rationale = (formData.get("rationale") as string | null)?.trim() ?? "";
  const category =
    (formData.get("category") as string | null)?.trim() ?? null;
  const sutradharMode =
    (formData.get("sutradhar_mode") as string | null)?.trim() ?? "none";
  const sutradhar_motivation =
    (formData.get("sutradhar_motivation") as string | null)?.trim() ?? null;
  const suggestedEmail =
    (formData.get("suggested_sutradhar_email") as string | null)?.trim() ?? "";

  if (!title || !central_question || !description || !topic_synthesis) {
    return {
      data: null,
      error:
        "Title, central question, topic description, and topic synthesis are required.",
    };
  }

  let wants_to_be_sutradhar = false;
  let requested_sutradhar_id: string | null = null;

  if (sutradharMode === "self") {
    wants_to_be_sutradhar = true;
    requested_sutradhar_id = userData.user.id;
  } else if (sutradharMode === "other") {
    if (!suggestedEmail) {
      return {
        data: null,
        error: "Enter the email of the person you suggest as Sutradhar.",
      };
    }
    const lookup = await lookupProfileByEmail(suggestedEmail);
    if (lookup.error || !lookup.data) {
      return { data: null, error: lookup.error ?? "Member not found." };
    }
    requested_sutradhar_id = lookup.data.id;
    wants_to_be_sutradhar = lookup.data.id === userData.user.id;
  }

  const { data, error } = await supabase
    .from("topic_applications")
    .insert({
      proposed_by_user_id: userData.user.id,
      requested_sutradhar_id,
      title,
      central_question,
      description,
      topic_synthesis,
      rationale: rationale || description,
      category,
      wants_to_be_sutradhar,
      sutradhar_motivation:
        sutradharMode === "self" ? sutradhar_motivation : null,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  const { data: proposer } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", userData.user.id)
    .single();

  const proposerName = (proposer?.name as string) || "A member";
  const sutradharHint =
    sutradharMode === "self"
      ? " Proposer volunteered as Sutradhar."
      : sutradharMode === "other"
        ? " A Sutradhar was suggested."
        : "";

  await notifyAdmins({
    type: "application_decision",
    title: `Topic proposal: “${title}”`,
    body: `${proposerName} proposed a topic.${sutradharHint}`,
    href: "/admin/topics",
    actorId: userData.user.id,
    metadata: { applicationId: data.id, kind: "topic_application" },
  });

  return { data: { id: data.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// approveTopicApplication  (admin only)
// ---------------------------------------------------------------------------

export async function approveTopicApplication(
  applicationId: string,
  sutradharId?: string | null
): Promise<{ data: { topicId: string } | null; error: string | null }> {
  const supabase = await createClient();

  // Verify caller is admin
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const { data: callerProfile, error: profileError } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  if (profileError || callerProfile?.global_role !== "admin") {
    return { data: null, error: "Admin access required." };
  }

  const assigneeId = sutradharId?.trim() || null;

  // Fetch the application
  const { data: application, error: appError } = await supabase
    .from("topic_applications")
    .select("*")
    .eq("id", applicationId)
    .single();

  if (appError || !application) {
    return { data: null, error: appError?.message ?? "Application not found." };
  }

  if (assigneeId) {
    const { data: assignee, error: assigneeError } = await supabase
      .from("profiles")
      .select("id, global_role")
      .eq("id", assigneeId)
      .single();

    if (assigneeError || !assignee) {
      return { data: null, error: assigneeError?.message ?? "Sutradhar user not found." };
    }

    if (
      assignee.global_role !== "sutradhar" &&
      assignee.global_role !== "admin"
    ) {
      const { error: promoteError } = await supabase
        .from("profiles")
        .update({ global_role: "sutradhar" })
        .eq("id", assigneeId)
        .neq("global_role", "admin");
      if (promoteError) {
        return { data: null, error: promoteError.message };
      }
    }
  }

  // Create the topic (Sutradhar optional — assign later via invite)
  const slug = generateSlug(application.title as string);

  const { data: newTopic, error: topicError } = await supabase
    .from("topics")
    .insert({
      title: application.title,
      slug,
      central_question: application.central_question,
      description:
        (application.description as string | null)?.trim() ||
        (application.rationale as string | null)?.trim() ||
        null,
      framing_note:
        (application.topic_synthesis as string | null)?.trim() || null,
      status: "approved",
      sutradhar_id: assigneeId,
      proposed_by_user_id: application.proposed_by_user_id,
    })
    .select("id")
    .single();

  if (topicError || !newTopic) {
    return { data: null, error: topicError?.message ?? "Failed to create topic." };
  }

  if (assigneeId) {
    const { error: roleError } = await supabase.from("topic_roles").insert({
      topic_id: newTopic.id,
      user_id: assigneeId,
      role: "sutradhar",
    });

    if (roleError) {
      return { data: null, error: roleError.message };
    }
  }

  // Mark the application approved
  await supabase
    .from("topic_applications")
    .update({ status: "approved" })
    .eq("id", applicationId);

  if (application.proposed_by_user_id) {
    await createNotification({
      recipientId: application.proposed_by_user_id as string,
      type: "application_decision",
      title: `Topic approved: “${application.title as string}”`,
      body: assigneeId
        ? "Your proposal is now an approved topic."
        : "Your proposal is now an approved topic. A Sutradhar will be invited separately.",
      href: `/topics/${slug}`,
      topicId: newTopic.id as string,
      actorId: userData.user.id,
    });
  }

  if (assigneeId) {
    await createNotification({
      recipientId: assigneeId,
      type: "sutradhar_invite",
      title: `Assigned as Sutradhar of “${application.title as string}”`,
      body: "Open Sutradhar Zone to curate this topic.",
      href: "/sutradhar/dashboard",
      topicId: newTopic.id as string,
      actorId: userData.user.id,
    });
  }

  return { data: { topicId: newTopic.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// transitionTopicStatus
// ---------------------------------------------------------------------------

// Valid transitions — each key can move to any of its array values
const VALID_TRANSITIONS: Record<TopicStatus, TopicStatus[]> = {
  proposed: ["approved"],
  approved: ["active"],
  active: ["mature"],
  mature: ["archived"],
  archived: [],
};

export async function transitionTopicStatus(
  topicId: string,
  newStatus: TopicStatus
): Promise<{ data: { id: string } | null; error: string | null }> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const { data: callerProfile, error: profileError } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  if (profileError || !callerProfile) {
    return { data: null, error: "Profile not found." };
  }

  const isAdmin = callerProfile.global_role === "admin";

  // Fetch the current topic
  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, status, sutradhar_id")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    return { data: null, error: topicError?.message ?? "Topic not found." };
  }

  const isTopicSutradhar = topic.sutradhar_id === userData.user.id;
  if (!isAdmin && !isTopicSutradhar) {
    return { data: null, error: "Only the topic Sutradhar or an admin can change status." };
  }

  // Sutradhar may move active → mature. Archive goes through publishClosingArchive.
  // Admin may perform any valid transition.
  if (!isAdmin) {
    const sutradharAllowed =
      (topic.status === "active" && newStatus === "mature") ||
      (topic.status === "mature" && newStatus === "archived");
    if (!sutradharAllowed) {
      return {
        data: null,
        error:
          "Sutradhar can move active topics to mature, or archive after publishing the closing documents.",
      };
    }
  }

  const currentStatus = topic.status as TopicStatus;
  const allowed = VALID_TRANSITIONS[currentStatus] ?? [];

  if (!allowed.includes(newStatus)) {
    return {
      data: null,
      error: `Cannot transition from '${currentStatus}' to '${newStatus}'. Allowed next states: ${allowed.join(", ") || "none"}.`,
    };
  }

  // Build the update payload
  const updatePayload: Record<string, unknown> = { status: newStatus };

  if (newStatus === "active") {
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 6);
    updatePayload.start_date = startDate.toISOString();
    updatePayload.end_date = endDate.toISOString();
  }

  const { data: updated, error: updateError } = await supabase
    .from("topics")
    .update(updatePayload)
    .eq("id", topicId)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Update failed." };
  }

  return { data: { id: updated.id as string }, error: null };
}

// ---------------------------------------------------------------------------
// updateTopicEndDate — Sutradhar sets topic expiry
// ---------------------------------------------------------------------------

export async function updateTopicEndDate(
  topicId: string,
  endDateIso: string
): Promise<{ data: { id: string; end_date: string } | null; error: string | null }> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "Authentication required." };
  }

  const end = new Date(endDateIso);
  if (Number.isNaN(end.getTime())) {
    return { data: null, error: "Invalid expiry date." };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  const isAdmin = callerProfile?.global_role === "admin";

  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, sutradhar_id, status")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    return { data: null, error: topicError?.message ?? "Topic not found." };
  }

  if (!isAdmin && topic.sutradhar_id !== userData.user.id) {
    return { data: null, error: "Only the topic Sutradhar can set the expiry date." };
  }

  if (topic.status === "archived") {
    return { data: null, error: "Archived topics cannot change expiry." };
  }

  const { data: updated, error: updateError } = await supabase
    .from("topics")
    .update({ end_date: end.toISOString() })
    .eq("id", topicId)
    .select("id, end_date")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to update expiry." };
  }

  revalidatePath("/sutradhar/dashboard");
  revalidatePath(`/sutradhar/${topicId}/closing`);

  return {
    data: { id: updated.id as string, end_date: updated.end_date as string },
    error: null,
  };
}

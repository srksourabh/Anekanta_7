"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isEmailConfigured, sendEmail } from "@/lib/email/send";
import type { GlobalRole } from "@/lib/types/roles";
import { isSutradhar } from "@/lib/types/roles";
import {
  buildSutradharInviteHtml,
  buildSutradharInviteSubject,
  buildSutradharInviteText,
} from "@/lib/email/sutradhar-invitation";
import {
  buildDrashtaInviteHtml,
  buildDrashtaInviteSubject,
  buildDrashtaInviteText,
} from "@/lib/email/drashta-invitation";
import { createNotification } from "@/lib/actions/notifications";
import { generateSlug } from "@/lib/actions/slug";

function appBaseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "https://anekanta-7.vercel.app").replace(
    /\/$/,
    ""
  );
}

function plainTextToHtml(text: string): string {
  return `<!DOCTYPE html><html><body style="font-family:Georgia,serif;line-height:1.6;color:#1A1A1A;max-width:640px;margin:0 auto;padding:24px;white-space:pre-wrap;">${text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1">$1</a>')}</body></html>`;
}
async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role, name, email")
    .eq("id", user.id)
    .single();

  if (!profile || profile.global_role !== "admin") {
    return { supabase: null, userId: null, profile: null, error: "Unauthorized" };
  }

  return { supabase, userId: user.id, profile, error: null };
}

async function requireAdminOrSutradhar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role, name, email")
    .eq("id", user.id)
    .single();

  if (!profile || !isSutradhar(profile.global_role as GlobalRole)) {
    return { supabase: null, userId: null, profile: null, error: "Unauthorized" };
  }

  return { supabase, userId: user.id, profile, error: null };
}

export async function getPendingSutradharApplications() {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("sutradhar_applications")
    .select(
      "*, profiles:user_id(name, email, profession, website, bio, global_role)"
    )
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return { data, error: dbError?.message || null };
}

/** Approved topics that can be assigned when promoting a Sutradhar applicant. */
export async function getAssignableTopics() {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("topics")
    .select("id, title, status, sutradhar_id")
    .in("status", ["approved", "active", "mature"])
    .order("title", { ascending: true });

  return { data, error: dbError?.message || null };
}

/** Business-rule error strings (mirrored in i18n adminErrors.*). */
const SUTRADHAR_RULES = {
  topicRequired:
    "Assign a topic when promoting to Sutradhar.",
  keepAtLeastOne:
    "Sutradhar must keep at least one topic",
  demoteHasTopics:
    "Reassign this user's topics before demoting from Sutradhar.",
  topicAndSutradharRequired: "Topic and Sutradhar are required.",
  cannotClearSutradhar: "Every topic must have a Sutradhar.",
} as const;

async function countTopicsForSutradhar(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  sutradharId: string,
  excludeTopicId?: string
): Promise<number> {
  let query = supabase
    .from("topics")
    .select("id", { count: "exact", head: true })
    .eq("sutradhar_id", sutradharId);
  if (excludeTopicId) {
    query = query.neq("id", excludeTopicId);
  }
  const { count } = await query;
  return count ?? 0;
}

/**
 * Block reassignment that would leave a Sutradhar (non-admin) with zero topics.
 * Admins may hold zero topics.
 */
async function assertPreviousKeepsTopic(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  previousId: string | null,
  topicId: string,
  newSutradharId: string
): Promise<string | null> {
  if (!previousId || previousId === newSutradharId) return null;

  const { data: prev } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", previousId)
    .single();

  if (!prev || prev.global_role !== "sutradhar") return null;

  const remaining = await countTopicsForSutradhar(
    supabase,
    previousId,
    topicId
  );
  if (remaining < 1) {
    return SUTRADHAR_RULES.keepAtLeastOne;
  }
  return null;
}

/**
 * Approve a Sutradhar application.
 * Pass an existing topicId, or "create_from_suggestion" to open their suggested topic.
 */
export async function approveSutradharApplication(
  applicationId: string,
  topicId: string
) {
  const { supabase, error, userId } = await requireAdmin();
  if (error || !supabase) return { error };

  const { data: app } = await supabase
    .from("sutradhar_applications")
    .select(
      "user_id, suggested_topic_title, suggested_central_question, suggested_description, suggested_topic_synthesis, suggested_rationale, subject_area"
    )
    .eq("id", applicationId)
    .single();

  if (!app) return { error: "Application not found" };

  const mode = topicId?.trim() ?? "";
  let resolvedTopicId = mode === "create_from_suggestion" ? "" : mode;

  if (!resolvedTopicId) {
    const title = (app.suggested_topic_title as string | null)?.trim();
    const question = (app.suggested_central_question as string | null)?.trim();
    const description =
      (app.suggested_description as string | null)?.trim() ||
      (app.suggested_rationale as string | null)?.trim() ||
      null;
    const topicSynthesis =
      (app.suggested_topic_synthesis as string | null)?.trim() ||
      (app.subject_area as string | null)?.trim() ||
      null;
    if (!title || !question) {
      return {
        error:
          "This application has no suggested topic. Assign an existing topic instead.",
      };
    }

    const slug = generateSlug(title);
    const { data: newTopic, error: topicError } = await supabase
      .from("topics")
      .insert({
        title,
        slug,
        central_question: question,
        description,
        framing_note: topicSynthesis,
        status: "approved",
        sutradhar_id: app.user_id,
        proposed_by_user_id: app.user_id,
      })
      .select("id")
      .single();

    if (topicError || !newTopic) {
      return { error: topicError?.message ?? "Failed to create topic." };
    }

    await supabase.from("topic_roles").insert({
      topic_id: newTopic.id,
      user_id: app.user_id,
      role: "sutradhar",
    });

    await supabase
      .from("profiles")
      .update({ global_role: "sutradhar" })
      .eq("id", app.user_id)
      .neq("global_role", "admin");

    resolvedTopicId = newTopic.id as string;
  } else {
    const assignError = await applyTopicSutradharAssignment(
      supabase,
      resolvedTopicId,
      app.user_id as string,
      userId
    );
    if (assignError) return { error: assignError };
  }

  const { error: updateError } = await supabase
    .from("sutradhar_applications")
    .update({ status: "approved" })
    .eq("id", applicationId);

  if (updateError) return { error: updateError.message };

  await createNotification({
    recipientId: app.user_id as string,
    type: "application_decision",
    title: "Sutradhar application approved",
    body: "Your application was approved. Open Sutradhar Zone to begin curation.",
    href: "/sutradhar/dashboard",
    topicId: resolvedTopicId,
  });

  return { error: null };
}

export async function rejectSutradharApplication(applicationId: string, note: string) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { error };

  const { data: app } = await supabase
    .from("sutradhar_applications")
    .select("user_id")
    .eq("id", applicationId)
    .single();

  const { error: dbError } = await supabase
    .from("sutradhar_applications")
    .update({ status: "rejected", admin_note: note })
    .eq("id", applicationId);

  if (!dbError && app?.user_id) {
    await supabase
      .from("profiles")
      .update({ global_role: "user" })
      .eq("id", app.user_id)
      .eq("global_role", "pending_sutradhar");

    await createNotification({
      recipientId: app.user_id as string,
      type: "application_decision",
      title: "Sutradhar application update",
      body: note.trim() || "Your Sutradhar application was not approved.",
      href: "/profile/apply-sutradhar",
    });
  }

  return { error: dbError?.message || null };
}

export async function getPendingTopicApplications() {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("topic_applications")
    .select(
      "*, profiles:proposed_by_user_id(name, email), requested:requested_sutradhar_id(id, name, email)"
    )
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return { data, error: dbError?.message || null };
}

export async function rejectTopicApplication(applicationId: string, note: string) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { error };

  const { data: app } = await supabase
    .from("topic_applications")
    .select("proposed_by_user_id, title")
    .eq("id", applicationId)
    .single();

  const { error: dbError } = await supabase
    .from("topic_applications")
    .update({ status: "rejected", admin_note: note })
    .eq("id", applicationId);

  if (!dbError && app?.proposed_by_user_id) {
    await createNotification({
      recipientId: app.proposed_by_user_id as string,
      type: "application_decision",
      title: "Topic proposal update",
      body:
        note.trim() ||
        `Your topic proposal “${app.title as string}” was not approved.`,
      href: "/topics/propose",
    });
  }

  return { error: dbError?.message || null };
}

export async function getAllUsers() {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("profiles")
    .select("id, name, email, global_role, profession, created_at")
    .order("created_at", { ascending: false });

  return { data, error: dbError?.message || null };
}

export type AssignableTopicOption = {
  id: string;
  title: string;
  status: string;
  sutradhar_id: string | null;
  sutradhar_name: string | null;
  is_orphan: boolean;
};

/** Topics available when promoting a user to Sutradhar (orphans first). */
export async function getAssignableTopicsForPromotion(): Promise<{
  data: AssignableTopicOption[] | null;
  error: string | null;
}> {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data: topics, error: topicError } = await supabase
    .from("topics")
    .select("id, title, status, sutradhar_id")
    .order("title", { ascending: true });

  if (topicError) return { data: null, error: topicError.message };

  const sutradharIds = [
    ...new Set(
      (topics ?? [])
        .map((t) => t.sutradhar_id as string | null)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  const nameMap = new Map<string, string>();
  if (sutradharIds.length > 0) {
    const { data: names } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", sutradharIds);
    for (const n of names ?? []) {
      nameMap.set(n.id as string, n.name as string);
    }
  }

  const options: AssignableTopicOption[] = (topics ?? []).map((t) => ({
    id: t.id as string,
    title: t.title as string,
    status: t.status as string,
    sutradhar_id: (t.sutradhar_id as string | null) ?? null,
    sutradhar_name: t.sutradhar_id
      ? nameMap.get(t.sutradhar_id as string) ?? null
      : null,
    is_orphan: !t.sutradhar_id,
  }));

  options.sort((a, b) => {
    if (a.is_orphan !== b.is_orphan) return a.is_orphan ? -1 : 1;
    return a.title.localeCompare(b.title);
  });

  return { data: options, error: null };
}

/**
 * Change a user's global role.
 * Promoting to Sutradhar requires `topicId` (assigned in the same flow).
 * Demoting from Sutradhar is blocked while they still own any topic.
 */
export async function changeUserRole(
  userId: string,
  newRole: GlobalRole,
  options?: { topicId?: string }
) {
  const { supabase, userId: adminId, error } = await requireAdmin();
  if (error || !supabase) return { error };

  if (!userId) return { error: "User is required." };

  const { data: target, error: targetError } = await supabase
    .from("profiles")
    .select("id, global_role, name")
    .eq("id", userId)
    .single();

  if (targetError || !target) {
    return { error: targetError?.message ?? "User not found." };
  }

  const currentRole = target.global_role as GlobalRole;

  if (currentRole === newRole) {
    return { error: null };
  }

  // Demote away from Sutradhar (not to admin): must not leave topics behind
  if (
    currentRole === "sutradhar" &&
    newRole !== "sutradhar" &&
    newRole !== "admin"
  ) {
    const owned = await countTopicsForSutradhar(supabase, userId);
    if (owned > 0) {
      return { error: SUTRADHAR_RULES.demoteHasTopics };
    }
  }

  // Promote to Sutradhar: require a topic if they don't already curate one
  if (newRole === "sutradhar") {
    const owned = await countTopicsForSutradhar(supabase, userId);
    if (owned < 1) {
      const topicId = options?.topicId?.trim();
      if (!topicId) {
        return { error: SUTRADHAR_RULES.topicRequired };
      }
      const assignError = await applyTopicSutradharAssignment(
        supabase,
        topicId,
        userId,
        adminId
      );
      if (assignError) return { error: assignError };
      return { error: null };
    }
  }

  const { error: dbError } = await supabase
    .from("profiles")
    .update({ global_role: newRole })
    .eq("id", userId);

  return { error: dbError?.message || null };
}

export async function sendSutradharInvitation(payload: {
  recipientEmail: string;
  recipientName: string;
  topicTitle: string;
  whyYou: string;
  senderName: string;
  subject?: string;
  bodyText?: string;
  topicId?: string;
  inviteToken?: string;
}) {
  // Only admins may invite someone to become a Sutradhar.
  const { supabase, userId, profile, error } = await requireAdmin();
  if (error || !supabase || !profile || !userId) {
    return { error: error ?? "Unauthorized", data: null };
  }

  const recipientEmail = payload.recipientEmail.trim().toLowerCase();
  const recipientName = payload.recipientName.trim();
  const topicTitle = payload.topicTitle.trim();
  const whyYou = payload.whyYou.trim();
  const senderName = payload.senderName.trim() || (profile.name as string) || "Anekanta Curator";
  const topicId = payload.topicId?.trim() || null;
  const inviteToken =
    payload.inviteToken?.trim() ||
    crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "").slice(0, 8);

  if (!recipientEmail || !recipientName || !topicTitle || !whyYou) {
    return {
      error: "Recipient name, email, topic, and “Why you” note are required.",
      data: null,
    };
  }

  if (!topicId) {
    return {
      error: "Select a topic. The invitee becomes Sutradhar of that topic on signup.",
      data: null,
    };
  }

  const { data: topicRow } = await supabase
    .from("topics")
    .select("id, title, sutradhar_id")
    .eq("id", topicId)
    .maybeSingle();
  if (!topicRow) {
    return { error: "Selected topic not found.", data: null };
  }
  if (topicRow.sutradhar_id) {
    return {
      error: "That topic already has a Sutradhar. Choose an unassigned topic.",
      data: null,
    };
  }

  // Only revoke a duplicate pending invite for the same email + topic.
  // Other pending topic invites stack and all assign on signup.
  await supabase
    .from("sutradhar_invitations")
    .update({ status: "revoked" })
    .eq("status", "pending")
    .eq("topic_id", topicId)
    .ilike("email", recipientEmail);

  const resolvedTopicTitle =
    (topicRow.title as string)?.trim() || topicTitle;

  const { error: inviteInsertError } = await supabase.from("sutradhar_invitations").insert({
    email: recipientEmail,
    recipient_name: recipientName,
    topic_title: resolvedTopicTitle,
    topic_id: topicId,
    token: inviteToken,
    invited_by: userId,
    status: "pending",
  });

  if (inviteInsertError) {
    return { error: inviteInsertError.message, data: null };
  }

  // If they already have an account, promote immediately
  let alreadyPromoted = false;
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, global_role")
    .ilike("email", recipientEmail)
    .maybeSingle();

  if (existingProfile?.id) {
    const assignError = await applyTopicSutradharAssignment(
      supabase,
      topicId,
      existingProfile.id as string,
      userId
    );
    if (assignError) {
      return { error: assignError, data: null };
    }

    await supabase
      .from("sutradhar_invitations")
      .update({
        status: "accepted",
        accepted_by: existingProfile.id,
        accepted_at: new Date().toISOString(),
      })
      .eq("token", inviteToken);

    alreadyPromoted = true;

    await createNotification({
      recipientId: existingProfile.id as string,
      type: "sutradhar_invite",
      title: `You are now Sutradhar of “${resolvedTopicTitle}”`,
      body: whyYou,
      href: "/sutradhar/dashboard",
      topicId,
      actorId: userId,
    });
  }

  if (!isEmailConfigured()) {
    // In-app notify already sent for existing accounts; email still required for new users
    if (alreadyPromoted) {
      return {
        error: null,
        data: {
          message: `Existing account promoted to Sutradhar of this topic. Email was not sent (SMTP not configured).`,
          emailId: null,
          signupUrl: null,
        },
      };
    }
    return {
      error:
        "Email is not configured. Set BREVO_SMTP_USER and BREVO_SMTP_PASS in the environment.",
      data: null,
    };
  }

  const appUrl = appBaseUrl();

  const signupUrl = `${appUrl}/signup?invite=${encodeURIComponent(inviteToken)}&email=${encodeURIComponent(recipientEmail)}`;
  const loginUrl = `${appUrl}/login?invite=${encodeURIComponent(inviteToken)}&email=${encodeURIComponent(recipientEmail)}`;

  const fields = {
    recipientName,
    recipientEmail,
    topicTitle: resolvedTopicTitle,
    whyYou,
    senderName,
    appUrl,
    signupUrl,
    loginUrl,
  };

  const subject =
    payload.subject?.trim() || buildSutradharInviteSubject(resolvedTopicTitle);
  // Prefer freshly generated body with real invite links over a stale preview draft
  const text = buildSutradharInviteText(fields);
  const html = buildSutradharInviteHtml(fields);

  // If admin edited the preview, use their subject but keep invite links intact in body
  // unless they heavily customized — then inject signup URL reminder is already in generated text.
  const finalText = payload.bodyText?.trim()?.includes(signupUrl)
    ? payload.bodyText.trim()
    : payload.bodyText?.trim()
      ? `${payload.bodyText.trim()}\n\n---\nAccept invitation (auto Sutradhar):\n${signupUrl}\n`
      : text;
  const finalHtml = payload.bodyText?.trim()?.includes(signupUrl)
    ? plainTextToHtml(finalText)
    : payload.bodyText?.trim()
      ? plainTextToHtml(finalText)
      : html;

  try {
    const { messageId } = await sendEmail({
      to: recipientEmail,
      subject,
      text: finalText,
      html: finalHtml,
      replyTo: (profile.email as string | null) ?? undefined,
    });

    return {
      error: null,
      data: {
        message: alreadyPromoted
          ? `Invitation sent to ${recipientEmail}. Existing account promoted to Sutradhar of this topic.`
          : `Invitation sent to ${recipientEmail} with signup link. They become Sutradhar of this topic on signup.`,
        emailId: messageId,
        signupUrl,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send invitation.";
    return { error: message, data: null };
  }
}

export async function sendDrashtaInvitation(payload: {
  recipientEmail: string;
  recipientName: string;
  topicId: string;
  whyYou: string;
  senderName: string;
  suggestedLens?: string;
  subject?: string;
  bodyText?: string;
}) {
  const { supabase, userId, profile, error } = await requireAdminOrSutradhar();
  if (error || !supabase || !profile || !userId) {
    return { error: error ?? "Unauthorized", data: null };
  }

  const recipientEmail = payload.recipientEmail.trim().toLowerCase();
  const recipientName = payload.recipientName.trim();
  const topicId = payload.topicId.trim();
  const whyYou = payload.whyYou.trim();
  const senderName =
    payload.senderName.trim() || (profile.name as string) || "Anekanta Sutradhar";
  const suggestedLens = payload.suggestedLens?.trim() || "";

  if (!recipientEmail || !recipientName || !topicId || !whyYou) {
    return {
      error: "Recipient name, email, topic, and “Why you” note are required.",
      data: null,
    };
  }

  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, title, slug, status, sutradhar_id")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    return { error: topicError?.message ?? "Topic not found.", data: null };
  }

  const isAdmin = profile.global_role === "admin";
  if (!isAdmin && topic.sutradhar_id !== userId) {
    return {
      error: "Only the Sutradhar of this topic (or an admin) can invite Drashtas.",
      data: null,
    };
  }

  if (!["approved", "active"].includes(topic.status as string)) {
    return {
      error: "Drashta invitations are only available for approved or active topics.",
      data: null,
    };
  }

  if (!isEmailConfigured()) {
    return {
      error:
        "Email is not configured. Set BREVO_SMTP_USER and BREVO_SMTP_PASS in the environment.",
      data: null,
    };
  }

  const appUrl = appBaseUrl();

  const fields = {
    recipientName,
    recipientEmail,
    topicTitle: topic.title as string,
    whyYou,
    senderName,
    appUrl,
    topicSlug: topic.slug as string,
    suggestedLens: suggestedLens || undefined,
  };

  const subject =
    payload.subject?.trim() || buildDrashtaInviteSubject(topic.title as string);
  const text = payload.bodyText?.trim() || buildDrashtaInviteText(fields);
  const html = payload.bodyText?.trim()
    ? plainTextToHtml(text)
    : buildDrashtaInviteHtml(fields);

  // If the invitee already has a profile, add them as Drashta on this topic.
  let roleAssigned = false;
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", recipientEmail)
    .maybeSingle();

  if (existingProfile?.id) {
    const { data: existingRole } = await supabase
      .from("topic_roles")
      .select("id")
      .eq("topic_id", topicId)
      .eq("user_id", existingProfile.id)
      .eq("role", "drashta")
      .maybeSingle();

    if (!existingRole) {
      const { error: roleError } = await supabase.from("topic_roles").insert({
        topic_id: topicId,
        user_id: existingProfile.id,
        role: "drashta",
      });
      if (roleError) {
        return { error: roleError.message, data: null };
      }
    }
    roleAssigned = true;
  }

  if (existingProfile?.id) {
    await createNotification({
      recipientId: existingProfile.id as string,
      type: "drashta_invite",
      title: `Invited as Drashta on “${topic.title as string}”`,
      body: whyYou,
      href: `/topics/${topic.slug as string}`,
      topicId,
      actorId: userId,
      metadata: suggestedLens ? { suggestedLens } : {},
    });
  }

  try {
    const { messageId } = await sendEmail({
      to: recipientEmail,
      subject,
      text,
      html,
      replyTo: (profile.email as string | null) ?? undefined,
    });

    return {
      error: null,
      data: {
        message: roleAssigned
          ? `Invitation sent to ${recipientEmail} and added as Drashta on this topic.`
          : `Invitation sent to ${recipientEmail}.`,
        emailId: messageId,
        roleAssigned,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send invitation.";
    // Still succeeded in-app for existing users
    if (existingProfile?.id) {
      return {
        error: null,
        data: {
          message: `In-app notification sent to ${recipientEmail}; email failed: ${message}`,
          emailId: null,
          roleAssigned,
        },
      };
    }
    return { error: message, data: null };
  }
}

export async function getInviteContext() {
  // Sutradhar invitation context — admin only.
  // Invite dropdown: topics that exist but are not yet assigned to any Sutradhar.
  const { supabase, profile, error } = await requireAdmin();
  if (error || !supabase || !profile) {
    return { data: null, error: error ?? "Unauthorized" };
  }

  const { data: topics, error: topicError } = await supabase
    .from("topics")
    .select("id, title, slug, status")
    .in("status", ["approved", "active"])
    .is("sutradhar_id", null)
    .order("title", { ascending: true });

  if (topicError) {
    return { data: null, error: topicError.message };
  }

  return {
    data: {
      senderName: (profile.name as string) || "Anekanta Curator",
      senderEmail: (profile.email as string) || "",
      topics: (topics ?? []) as {
        id: string;
        title: string;
        slug: string;
        status: string;
      }[],
      appUrl: appBaseUrl(),
    },
    error: null,
  };
}

export async function getDrashtaInviteContext() {
  const { supabase, userId, profile, error } = await requireAdminOrSutradhar();
  if (error || !supabase || !profile || !userId) {
    return { data: null, error: error ?? "Unauthorized" };
  }

  const isAdmin = profile.global_role === "admin";
  let topicQuery = supabase
    .from("topics")
    .select("id, title, slug, status")
    .in("status", ["approved", "active"])
    .order("title", { ascending: true });

  if (!isAdmin) {
    topicQuery = topicQuery.eq("sutradhar_id", userId);
  }

  const { data: topics, error: topicError } = await topicQuery;

  if (topicError) {
    return { data: null, error: topicError.message };
  }

  return {
    data: {
      senderName: (profile.name as string) || "Anekanta Sutradhar",
      senderEmail: (profile.email as string) || "",
      topics: (topics ?? []) as {
        id: string;
        title: string;
        slug: string;
        status: string;
      }[],
      appUrl: appBaseUrl(),
    },
    error: null,
  };
}

export type AdminActivityEvent = {
  id: string;
  created_at: string;
  topic_id: string | null;
  topic_title: string | null;
  target_type: string;
  target_id: string;
  action: string;
  reason: string | null;
  performed_by: string;
  actor_name: string | null;
  actor_role: string | null;
  source: string;
};

export type AdminSutradharSummary = {
  id: string;
  name: string;
  email: string | null;
  global_role: string;
  topic_count: number;
};

/** Chronological feed: moderation events + statement edits (newest first). */
export async function getGlobalModerationLog(limit = 50): Promise<{
  data: AdminActivityEvent[] | null;
  sutradhars: AdminSutradharSummary[] | null;
  error: string | null;
}> {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) {
    return { data: null, sutradhars: null, error };
  }

  const [{ data: rows, error: feedError }, { data: sutradharProfiles }] =
    await Promise.all([
      supabase
        .from("admin_activity_feed")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit),
      supabase
        .from("profiles")
        .select("id, name, email, global_role")
        .in("global_role", ["sutradhar", "admin"])
        .order("name", { ascending: true }),
    ]);

  if (feedError) {
    return { data: null, sutradhars: null, error: feedError.message };
  }

  const topicIds = [
    ...new Set(
      (rows ?? [])
        .map((r) => r.topic_id as string | null)
        .filter((id): id is string => Boolean(id))
    ),
  ];
  const actorIds = [
    ...new Set((rows ?? []).map((r) => r.performed_by as string).filter(Boolean)),
  ];

  const [{ data: topics }, { data: actors }, { data: topicRoles }] =
    await Promise.all([
      topicIds.length
        ? supabase.from("topics").select("id, title").in("id", topicIds)
        : Promise.resolve({ data: [] as { id: string; title: string }[] }),
      actorIds.length
        ? supabase
            .from("profiles")
            .select("id, name, global_role")
            .in("id", actorIds)
        : Promise.resolve({
            data: [] as { id: string; name: string; global_role: string }[],
          }),
      supabase
        .from("topics")
        .select("id, sutradhar_id")
        .not("sutradhar_id", "is", null),
    ]);

  const topicMap = new Map((topics ?? []).map((t) => [t.id, t.title as string]));
  const actorMap = new Map(
    (actors ?? []).map((a) => [
      a.id,
      { name: a.name as string, role: a.global_role as string },
    ])
  );

  const topicCountBySutradhar = new Map<string, number>();
  for (const t of topicRoles ?? []) {
    const sid = t.sutradhar_id as string;
    topicCountBySutradhar.set(sid, (topicCountBySutradhar.get(sid) ?? 0) + 1);
  }

  const events: AdminActivityEvent[] = (rows ?? []).map((r) => {
    const actor = actorMap.get(r.performed_by as string);
    return {
      id: `${r.source}-${r.id}`,
      created_at: r.created_at as string,
      topic_id: (r.topic_id as string | null) ?? null,
      topic_title: r.topic_id
        ? topicMap.get(r.topic_id as string) ?? null
        : null,
      target_type: r.target_type as string,
      target_id: r.target_id as string,
      action: r.action as string,
      reason: (r.reason as string | null) ?? null,
      performed_by: r.performed_by as string,
      actor_name: actor?.name ?? null,
      actor_role: actor?.role ?? null,
      source: r.source as string,
    };
  });

  const sutradhars: AdminSutradharSummary[] = (sutradharProfiles ?? []).map(
    (p) => ({
      id: p.id as string,
      name: p.name as string,
      email: (p.email as string | null) ?? null,
      global_role: p.global_role as string,
      topic_count: topicCountBySutradhar.get(p.id as string) ?? 0,
    })
  );

  return { data: events, sutradhars, error: null };
}

export type ActivitySegment = "week" | "month" | "year";

export type AdminUserActivityEvent = AdminActivityEvent & {
  actor_email: string | null;
};

/** Full platform activity for all users (signups, contributions, invites, moderation, …). */
export async function getAdminUserActivityLog(limit = 3000): Promise<{
  data: AdminUserActivityEvent[] | null;
  users: { id: string; name: string; email: string | null }[] | null;
  error: string | null;
}> {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) {
    return { data: null, users: null, error };
  }

  const [{ data: rows, error: feedError }, { data: allUsers }] =
    await Promise.all([
      supabase
        .from("admin_user_activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit),
      supabase
        .from("profiles")
        .select("id, name, email")
        .order("name", { ascending: true }),
    ]);

  if (feedError) {
    return { data: null, users: null, error: feedError.message };
  }

  const topicIds = [
    ...new Set(
      (rows ?? [])
        .map((r) => r.topic_id as string | null)
        .filter((id): id is string => Boolean(id))
    ),
  ];
  const actorIds = [
    ...new Set(
      (rows ?? []).map((r) => r.performed_by as string).filter(Boolean)
    ),
  ];

  const [{ data: topics }, { data: actors }] = await Promise.all([
    topicIds.length
      ? supabase.from("topics").select("id, title").in("id", topicIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    actorIds.length
      ? supabase
          .from("profiles")
          .select("id, name, email, global_role")
          .in("id", actorIds)
      : Promise.resolve({
          data: [] as {
            id: string;
            name: string;
            email: string | null;
            global_role: string;
          }[],
        }),
  ]);

  const topicMap = new Map((topics ?? []).map((t) => [t.id, t.title as string]));
  const actorMap = new Map(
    (actors ?? []).map((a) => [
      a.id,
      {
        name: a.name as string,
        email: (a.email as string | null) ?? null,
        role: a.global_role as string,
      },
    ])
  );

  const events: AdminUserActivityEvent[] = (rows ?? []).map((r) => {
    const actor = actorMap.get(r.performed_by as string);
    return {
      id: `${r.source}-${r.id}`,
      created_at: r.created_at as string,
      topic_id: (r.topic_id as string | null) ?? null,
      topic_title: r.topic_id
        ? topicMap.get(r.topic_id as string) ?? null
        : null,
      target_type: r.target_type as string,
      target_id: r.target_id as string,
      action: r.action as string,
      reason: (r.reason as string | null) ?? null,
      performed_by: r.performed_by as string,
      actor_name: actor?.name ?? null,
      actor_email: actor?.email ?? null,
      actor_role: actor?.role ?? null,
      source: r.source as string,
    };
  });

  return {
    data: events,
    users: (allUsers ?? []).map((u) => ({
      id: u.id as string,
      name: u.name as string,
      email: (u.email as string | null) ?? null,
    })),
    error: null,
  };
}

export type AdminLensInclination = {
  lens_id: number;
  name: string;
  short_label: string;
  statement_count: number;
  contributor_count: number;
};

export type AdminManagedTopic = {
  id: string;
  title: string;
  slug: string;
  status: string;
  sutradhar_id: string | null;
  sutradhar_name: string | null;
  created_at: string;
  end_date: string | null;
  /** Visible statement count (contributions). */
  statement_count: number;
  /** Distinct authors who contributed a visible statement. */
  contributor_count: number;
  /** Distinct lenses with ≥1 visible statement (of LENS_COUNT). */
  active_lens_count: number;
  /** Featured ("diamond") statement count. */
  featured_count: number;
  /** Per-lens statement/contributor breakdown (all 7 lenses, ordered). */
  lens_inclinations: AdminLensInclination[];
};

export type SutradharCandidate = {
  id: string;
  name: string;
  email: string | null;
  global_role: string;
};

type LensBucket = {
  statement_count: number;
  authors: Set<string>;
};

type TopicStatementAgg = {
  statement_count: number;
  authors: Set<string>;
  lenses: Set<number>;
  featured_count: number;
  byLens: Map<number, LensBucket>;
};

/** Compact labels for admin inclination chips (lens id → short name). */
const ADMIN_LENS_SHORT: Record<number, string> = {
  1: "Agree",
  2: "Disagree",
  3: "Both",
  4: "Complex",
  5: "Agree+C",
  6: "Disagree+C",
  7: "ADC",
};

export async function getAdminManagedTopics(): Promise<{
  data: AdminManagedTopic[] | null;
  candidates: SutradharCandidate[] | null;
  error: string | null;
}> {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) {
    return { data: null, candidates: null, error };
  }

  // All topics (including mature/archived), one statements pass, lens catalog.
  const [
    { data: topics, error: topicError },
    { data: candidates, error: candError },
    { data: statements, error: stmtError },
    { data: lensTypes, error: lensError },
  ] = await Promise.all([
    supabase
      .from("topics")
      .select("id, title, slug, status, sutradhar_id, created_at, end_date")
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, name, email, global_role")
      .in("global_role", ["user", "pending_sutradhar", "sutradhar", "admin"])
      .order("name", { ascending: true }),
    supabase
      .from("statements")
      .select("topic_id, author_id, lens_type_id, is_featured")
      .eq("status", "visible"),
    supabase
      .from("lens_types")
      .select("id, name_en, display_order")
      .order("display_order", { ascending: true }),
  ]);

  if (topicError) {
    return { data: null, candidates: null, error: topicError.message };
  }
  if (candError) {
    return { data: null, candidates: null, error: candError.message };
  }
  if (stmtError) {
    return { data: null, candidates: null, error: stmtError.message };
  }
  if (lensError) {
    return { data: null, candidates: null, error: lensError.message };
  }

  const orderedLenses = (lensTypes ?? []).map((l) => ({
    id: l.id as number,
    name: l.name_en as string,
    short_label: ADMIN_LENS_SHORT[l.id as number] ?? (l.name_en as string),
  }));

  const metricsByTopic = new Map<string, TopicStatementAgg>();
  for (const row of statements ?? []) {
    const topicId = row.topic_id as string;
    const lensId = row.lens_type_id as number;
    const authorId = row.author_id as string;
    let agg = metricsByTopic.get(topicId);
    if (!agg) {
      agg = {
        statement_count: 0,
        authors: new Set(),
        lenses: new Set(),
        featured_count: 0,
        byLens: new Map(),
      };
      metricsByTopic.set(topicId, agg);
    }
    agg.statement_count += 1;
    agg.authors.add(authorId);
    agg.lenses.add(lensId);
    if (row.is_featured) agg.featured_count += 1;

    let bucket = agg.byLens.get(lensId);
    if (!bucket) {
      bucket = { statement_count: 0, authors: new Set() };
      agg.byLens.set(lensId, bucket);
    }
    bucket.statement_count += 1;
    bucket.authors.add(authorId);
  }

  const nameMap = new Map<string, string>();
  for (const c of candidates ?? []) {
    nameMap.set(c.id as string, c.name as string);
  }

  const missingSutradharIds = [
    ...new Set(
      (topics ?? [])
        .map((t) => t.sutradhar_id as string | null)
        .filter((id): id is string => id != null && !nameMap.has(id))
    ),
  ];

  if (missingSutradharIds.length > 0) {
    const { data: names } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", missingSutradharIds);
    for (const n of names ?? []) {
      nameMap.set(n.id as string, n.name as string);
    }
  }

  const managed: AdminManagedTopic[] = (topics ?? []).map((t) => {
    const metrics = metricsByTopic.get(t.id as string);
    const lens_inclinations: AdminLensInclination[] = orderedLenses.map(
      (lens) => {
        const bucket = metrics?.byLens.get(lens.id);
        return {
          lens_id: lens.id,
          name: lens.name,
          short_label: lens.short_label,
          statement_count: bucket?.statement_count ?? 0,
          contributor_count: bucket?.authors.size ?? 0,
        };
      }
    );

    return {
      id: t.id as string,
      title: t.title as string,
      slug: t.slug as string,
      status: t.status as string,
      sutradhar_id: (t.sutradhar_id as string | null) ?? null,
      sutradhar_name: t.sutradhar_id
        ? nameMap.get(t.sutradhar_id as string) ?? null
        : null,
      created_at: t.created_at as string,
      end_date: (t.end_date as string | null) ?? null,
      statement_count: metrics?.statement_count ?? 0,
      contributor_count: metrics?.authors.size ?? 0,
      active_lens_count: metrics?.lenses.size ?? 0,
      featured_count: metrics?.featured_count ?? 0,
      lens_inclinations,
    };
  });

  return {
    data: managed,
    candidates: (candidates ?? []) as SutradharCandidate[],
    error: null,
  };
}

/**
 * Core assign/reassign. Enforces one Sutradhar per topic (single FK),
 * promotes assignee to Sutradhar, and blocks leaving the previous Sutradhar
 * with zero topics.
 */
async function applyTopicSutradharAssignment(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  topicId: string,
  sutradharId: string,
  performedBy: string | null
): Promise<string | null> {
  if (!topicId || !sutradharId) {
    return SUTRADHAR_RULES.topicAndSutradharRequired;
  }

  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, sutradhar_id, title")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    return topicError?.message ?? "Topic not found.";
  }

  const { data: assignee, error: assigneeError } = await supabase
    .from("profiles")
    .select("id, global_role, name")
    .eq("id", sutradharId)
    .single();

  if (assigneeError || !assignee) {
    return assigneeError?.message ?? "User not found.";
  }

  const previousId = topic.sutradhar_id as string | null;

  const keepError = await assertPreviousKeepsTopic(
    supabase,
    previousId,
    topicId,
    sutradharId
  );
  if (keepError) return keepError;

  const role = assignee.global_role as string;
  if (role !== "sutradhar" && role !== "admin") {
    const { error: promoteError } = await supabase
      .from("profiles")
      .update({ global_role: "sutradhar" })
      .eq("id", sutradharId)
      .neq("global_role", "admin");
    if (promoteError) return promoteError.message;
  }

  const { error: updateError } = await supabase
    .from("topics")
    .update({ sutradhar_id: sutradharId })
    .eq("id", topicId);

  if (updateError) return updateError.message;

  if (previousId && previousId !== sutradharId) {
    await supabase
      .from("topic_roles")
      .delete()
      .eq("topic_id", topicId)
      .eq("user_id", previousId)
      .eq("role", "sutradhar");
  }

  const { data: existingRole } = await supabase
    .from("topic_roles")
    .select("id")
    .eq("topic_id", topicId)
    .eq("user_id", sutradharId)
    .eq("role", "sutradhar")
    .maybeSingle();

  if (!existingRole) {
    const { error: roleError } = await supabase.from("topic_roles").insert({
      topic_id: topicId,
      user_id: sutradharId,
      role: "sutradhar",
    });
    if (roleError) return roleError.message;
  }

  if (performedBy) {
    await supabase.from("moderation_events").insert({
      topic_id: topicId,
      target_type: "topic",
      target_id: topicId,
      action: previousId ? "reassign_sutradhar" : "assign_sutradhar",
      reason: previousId
        ? `Reassigned Sutradhar to ${assignee.name as string}`
        : `Assigned Sutradhar ${assignee.name as string}`,
      performed_by: performedBy,
    });
  }

  return null;
}

/** Assign or change a topic's Sutradhar (admin only). */
export async function assignTopicSutradhar(
  topicId: string,
  sutradharId: string
): Promise<{ error: string | null }> {
  const { supabase, userId, error } = await requireAdmin();
  if (error || !supabase || !userId) return { error: error ?? "Unauthorized" };

  const assignError = await applyTopicSutradharAssignment(
    supabase,
    topicId,
    sutradharId,
    userId
  );
  return { error: assignError };
}

/** Pending topic suggestions (applications) for admin review. */
export async function getTopicSuggestions(limit = 50) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("topic_applications")
    .select("*, profiles:proposed_by_user_id(name, email)")
    .order("created_at", { ascending: false })
    .limit(limit);

  return { data, error: dbError?.message || null };
}

export async function getSystemSettings() {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("system_settings")
    .select("*")
    .order("key");

  return { data, error: dbError?.message || null };
}

export async function updateSystemSetting(key: string, value: unknown) {
  const { supabase, userId, error } = await requireAdmin();
  if (error || !supabase) return { error };

  const { error: dbError } = await supabase
    .from("system_settings")
    .upsert({ key, value, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: "key" });

  return { error: dbError?.message || null };
}

export async function getAdminStats() {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const [
    users,
    admins,
    sutradhars,
    pendingSutradhars,
    pendingTopics,
    activeTopics,
    approvedTopics,
    closedTopics,
    orphanTopics,
    statements,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("global_role", "admin"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("global_role", "sutradhar"),
    supabase
      .from("sutradhar_applications")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("topic_applications")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("topics")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("topics")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved"),
    supabase
      .from("topics")
      .select("id", { count: "exact", head: true })
      .in("status", ["mature", "archived"]),
    supabase
      .from("topics")
      .select("id", { count: "exact", head: true })
      .is("sutradhar_id", null),
    supabase.from("statements").select("id", { count: "exact", head: true }),
  ]);

  return {
    data: {
      totalUsers: users.count || 0,
      adminUsers: admins.count || 0,
      sutradharUsers: sutradhars.count || 0,
      pendingSutradharApps: pendingSutradhars.count || 0,
      pendingTopicApps: pendingTopics.count || 0,
      activeTopics: activeTopics.count || 0,
      approvedTopics: approvedTopics.count || 0,
      closedTopics: closedTopics.count || 0,
      orphanTopics: orphanTopics.count || 0,
      totalStatements: statements.count || 0,
    },
    error: null,
  };
}

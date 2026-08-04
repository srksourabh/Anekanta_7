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
    .select("*, profiles:user_id(name, email, profession, website, bio)")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return { data, error: dbError?.message || null };
}

export async function approveSutradharApplication(applicationId: string) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { error };

  const { data: app } = await supabase
    .from("sutradhar_applications")
    .select("user_id")
    .eq("id", applicationId)
    .single();

  if (!app) return { error: "Application not found" };

  const { error: updateError } = await supabase
    .from("sutradhar_applications")
    .update({ status: "approved" })
    .eq("id", applicationId);

  if (updateError) return { error: updateError.message };

  const { error: roleError } = await supabase
    .from("profiles")
    .update({ global_role: "sutradhar" })
    .eq("id", app.user_id);

  return { error: roleError?.message || null };
}

export async function rejectSutradharApplication(applicationId: string, note: string) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { error };

  const { error: dbError } = await supabase
    .from("sutradhar_applications")
    .update({ status: "rejected", admin_note: note })
    .eq("id", applicationId);

  return { error: dbError?.message || null };
}

export async function getPendingTopicApplications() {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("topic_applications")
    .select("*, profiles:proposed_by_user_id(name, email)")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return { data, error: dbError?.message || null };
}

export async function rejectTopicApplication(applicationId: string, note: string) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { error };

  const { error: dbError } = await supabase
    .from("topic_applications")
    .update({ status: "rejected", admin_note: note })
    .eq("id", applicationId);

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

export async function changeUserRole(userId: string, newRole: GlobalRole) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { error };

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
    .select("id, title")
    .eq("id", topicId)
    .maybeSingle();
  if (!topicRow) {
    return { error: "Selected topic not found.", data: null };
  }

  // Revoke prior pending invites for this email so only the latest applies
  await supabase
    .from("sutradhar_invitations")
    .update({ status: "revoked" })
    .eq("status", "pending")
    .ilike("email", recipientEmail);

  const { error: inviteInsertError } = await supabase.from("sutradhar_invitations").insert({
    email: recipientEmail,
    recipient_name: recipientName,
    topic_title: topicTitle,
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
    if (existingProfile.global_role !== "admin") {
      await supabase
        .from("profiles")
        .update({ global_role: "sutradhar" })
        .eq("id", existingProfile.id);
    }

    if (topicId) {
      await supabase
        .from("topics")
        .update({ sutradhar_id: existingProfile.id })
        .eq("id", topicId);

      const { data: existingRole } = await supabase
        .from("topic_roles")
        .select("id")
        .eq("topic_id", topicId)
        .eq("user_id", existingProfile.id)
        .eq("role", "sutradhar")
        .maybeSingle();

      if (!existingRole) {
        await supabase.from("topic_roles").insert({
          topic_id: topicId,
          user_id: existingProfile.id,
          role: "sutradhar",
        });
      }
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
  }

  if (!isEmailConfigured()) {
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
    topicTitle,
    whyYou,
    senderName,
    appUrl,
    signupUrl,
    loginUrl,
  };

  const subject =
    payload.subject?.trim() || buildSutradharInviteSubject(topicTitle);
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
    return { error: message, data: null };
  }
}

export async function getInviteContext() {
  // Sutradhar invitation context — admin only.
  const { supabase, profile, error } = await requireAdmin();
  if (error || !supabase || !profile) {
    return { data: null, error: error ?? "Unauthorized" };
  }

  const { data: topics, error: topicError } = await supabase
    .from("topics")
    .select("id, title, slug, status")
    .in("status", ["approved", "active"])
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

export async function getGlobalModerationLog(limit = 50) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { data: null, error };

  const { data, error: dbError } = await supabase
    .from("moderation_events")
    .select("*, profiles:performed_by(name), topics:topic_id(title)")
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

  const [users, pendingSutradhars, pendingTopics, activeTopics, statements] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("sutradhar_applications").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("topic_applications").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("topics").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("statements").select("id", { count: "exact", head: true }),
  ]);

  return {
    data: {
      totalUsers: users.count || 0,
      pendingSutradharApps: pendingSutradhars.count || 0,
      pendingTopicApps: pendingTopics.count || 0,
      activeTopics: activeTopics.count || 0,
      totalStatements: statements.count || 0,
    },
    error: null,
  };
}

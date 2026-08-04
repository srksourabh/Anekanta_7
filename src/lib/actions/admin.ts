"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Resend } from "resend";
import type { GlobalRole } from "@/lib/types/roles";
import { isSutradhar } from "@/lib/types/roles";
import {
  buildSutradharInviteHtml,
  buildSutradharInviteSubject,
  buildSutradharInviteText,
} from "@/lib/email/sutradhar-invitation";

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
}) {
  const { profile, error } = await requireAdminOrSutradhar();
  if (error || !profile) return { error: error ?? "Unauthorized", data: null };

  const recipientEmail = payload.recipientEmail.trim().toLowerCase();
  const recipientName = payload.recipientName.trim();
  const topicTitle = payload.topicTitle.trim();
  const whyYou = payload.whyYou.trim();
  const senderName = payload.senderName.trim() || (profile.name as string) || "Anekanta Curator";

  if (!recipientEmail || !recipientName || !topicTitle || !whyYou) {
    return {
      error: "Recipient name, email, topic, and “Why you” note are required.",
      data: null,
    };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      error: "Email is not configured. Set RESEND_API_KEY in the environment.",
      data: null,
    };
  }

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://anekanta-7.vercel.app").replace(
    /\/$/,
    ""
  );
  const from =
    process.env.RESEND_FROM_EMAIL ?? "Anekanta <noreply@ultimatesolutions.in>";

  const fields = {
    recipientName,
    recipientEmail,
    topicTitle,
    whyYou,
    senderName,
    appUrl,
  };

  const subject =
    payload.subject?.trim() || buildSutradharInviteSubject(topicTitle);
  const text = payload.bodyText?.trim() || buildSutradharInviteText(fields);
  const html = payload.bodyText?.trim()
    ? `<!DOCTYPE html><html><body style="font-family:Georgia,serif;line-height:1.6;color:#1A1A1A;max-width:640px;margin:0 auto;padding:24px;white-space:pre-wrap;">${text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(
          /(https?:\/\/[^\s]+)/g,
          '<a href="$1">$1</a>'
        )}</body></html>`
    : buildSutradharInviteHtml(fields);

  try {
    const resend = new Resend(apiKey);
    const { data, error: sendError } = await resend.emails.send({
      from,
      to: [recipientEmail],
      subject,
      text,
      html,
      replyTo: (profile.email as string | null) ?? undefined,
    });

    if (sendError) {
      return { error: sendError.message, data: null };
    }

    return {
      error: null,
      data: {
        message: `Invitation sent to ${recipientEmail}.`,
        emailId: data?.id ?? null,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send invitation.";
    return { error: message, data: null };
  }
}

export async function getInviteContext() {
  const { supabase, profile, error } = await requireAdminOrSutradhar();
  if (error || !supabase || !profile) {
    return { data: null, error: error ?? "Unauthorized" };
  }

  const { data: topics, error: topicError } = await supabase
    .from("topics")
    .select("id, title, status")
    .in("status", ["approved", "active"])
    .order("title", { ascending: true });

  if (topicError) {
    return { data: null, error: topicError.message };
  }

  return {
    data: {
      senderName: (profile.name as string) || "Anekanta Curator",
      senderEmail: (profile.email as string) || "",
      topics: (topics ?? []) as { id: string; title: string; status: string }[],
      appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "https://anekanta-7.vercel.app").replace(
        /\/$/,
        ""
      ),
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

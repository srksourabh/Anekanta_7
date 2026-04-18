"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { GlobalRole } from "@/lib/types/roles";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.global_role !== "admin") {
    return { supabase: null, userId: null, error: "Unauthorized" };
  }

  return { supabase, userId: user.id, error: null };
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

export async function sendSutradharInvitation(email: string, note: string) {
  const { supabase, error } = await requireAdmin();
  if (error || !supabase) return { error };

  // Check if user already exists
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, global_role")
    .eq("email", email)
    .single();

  if (existing) {
    // User exists — promote directly
    const { error: roleError } = await supabase
      .from("profiles")
      .update({ global_role: "sutradhar" })
      .eq("id", existing.id);

    return { error: roleError?.message || null };
  }

  // User doesn't exist — create a pending invitation record
  // They'll be auto-approved when they sign up
  // For MVP, we just return a message to invite them manually
  return { error: null, data: { message: `No account found for ${email}. Ask them to sign up first, then promote them.` } };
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

"use server";

import { createClient } from "@/lib/supabase/server";
import { notifyAdmins } from "@/lib/actions/notifications";

export async function submitSutradharApplication(formData: FormData): Promise<{
  data: { id: string } | null;
  error: string | null;
}> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { data: null, error: "You must be signed in to apply." };
  }

  const motivation = (formData.get("motivation") as string | null)?.trim() ?? "";
  const expertise =
    (formData.get("expertise_note") as string | null)?.trim() || null;
  const subjectArea =
    (formData.get("subject_area") as string | null)?.trim() ?? "";
  const suggestedTopicTitle =
    (formData.get("suggested_topic_title") as string | null)?.trim() ?? "";
  const suggestedCentralQuestion =
    (formData.get("suggested_central_question") as string | null)?.trim() ?? "";
  const suggestedDescription =
    (formData.get("suggested_description") as string | null)?.trim() ?? "";
  const suggestedTopicSynthesis =
    (formData.get("suggested_topic_synthesis") as string | null)?.trim() ?? "";
  const suggestedRationale =
    (formData.get("suggested_rationale") as string | null)?.trim() || null;

  if (!motivation) {
    return { data: null, error: "Please describe your motivation." };
  }
  if (!subjectArea) {
    return {
      data: null,
      error: "Please describe the subject area you want to curate.",
    };
  }
  if (
    !suggestedTopicTitle ||
    !suggestedCentralQuestion ||
    !suggestedDescription ||
    !suggestedTopicSynthesis
  ) {
    return {
      data: null,
      error:
        "Please suggest a topic with title, central question, description, and topic synthesis.",
    };
  }

  const { data: existing } = await supabase
    .from("sutradhar_applications")
    .select("id, status")
    .eq("user_id", userData.user.id)
    .eq("status", "pending")
    .maybeSingle();

  if (existing) {
    return { data: null, error: "You already have a pending application." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, global_role")
    .eq("id", userData.user.id)
    .single();

  const { data, error } = await supabase
    .from("sutradhar_applications")
    .insert({
      user_id: userData.user.id,
      motivation,
      expertise_note: expertise,
      subject_area: subjectArea,
      suggested_topic_title: suggestedTopicTitle,
      suggested_central_question: suggestedCentralQuestion,
      suggested_description: suggestedDescription,
      suggested_topic_synthesis: suggestedTopicSynthesis,
      suggested_rationale: suggestedRationale,
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !data) {
    return { data: null, error: error?.message ?? "Failed to submit application." };
  }

  // Mark as pending_sutradhar unless already sutradhar/admin
  const role = profile?.global_role as string | undefined;
  if (role === "user") {
    await supabase
      .from("profiles")
      .update({ global_role: "pending_sutradhar" })
      .eq("id", userData.user.id);
  }

  const applicantName = (profile?.name as string) || "An applicant";
  await notifyAdmins({
    type: "application_decision",
    title: `Pending Sutradhar: ${applicantName}`,
    body: `Subject: ${subjectArea}. Suggested topic: “${suggestedTopicTitle}”.`,
    href: "/admin/applications",
    actorId: userData.user.id,
    metadata: { applicationId: data.id, kind: "sutradhar_application" },
  });

  return { data: { id: data.id as string }, error: null };
}

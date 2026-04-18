import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar } from "@/lib/types/roles";
import { StatusForm } from "./status-form";
import type { GlobalRole, TopicStatus } from "@/lib/types/roles";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ topicId: string }>;
}

export const metadata: Metadata = {
  title: "Change Topic Status — Anekanta",
};

// Mirrors VALID_TRANSITIONS in topics.ts — duplicated here to avoid importing
// server-only internals into a page that itself is server-rendered
const VALID_TRANSITIONS: Record<TopicStatus, TopicStatus[]> = {
  proposed: ["approved"],
  approved: ["active"],
  active: ["mature"],
  mature: ["archived"],
  archived: [],
};

const STATUS_DESCRIPTION: Record<TopicStatus, string> = {
  proposed: "The topic has been submitted and is awaiting review.",
  approved: "The topic has been approved and is ready to open for contributions.",
  active: "Contributions are open. Participants can submit and discuss statements.",
  mature: "The contribution window has closed. The Sutradhar can now write the synthesis.",
  archived: "The topic has been archived. The synthesis has been published.",
};

export default async function StatusPage({ params }: PageProps) {
  const { topicId } = await params;

  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  if (!profile || !isSutradhar(profile.global_role as GlobalRole)) {
    redirect("/");
  }

  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, title, status, sutradhar_id")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    notFound();
  }

  const isAdmin = profile.global_role === "admin";
  if (!isAdmin && topic.sutradhar_id !== userData.user.id) {
    redirect("/sutradhar/dashboard");
  }

  const currentStatus = topic.status as TopicStatus;
  const nextStatuses = VALID_TRANSITIONS[currentStatus];

  return (
    <main className="max-w-[680px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Sutradhar / Status
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-2">
        {topic.title}
      </h1>
      <p className="text-warm-grey text-base mb-12">
        {STATUS_DESCRIPTION[currentStatus]}
      </p>

      <div className="border border-charcoal/10 p-8">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-6">
          Transition Status
        </h2>

        <StatusForm
          topicId={topicId}
          currentStatus={currentStatus}
          nextStatuses={nextStatuses}
        />
      </div>
    </main>
  );
}

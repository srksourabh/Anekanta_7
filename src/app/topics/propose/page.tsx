import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ProposeForm } from "./propose-form";

import type { Metadata } from "next";
import { noIndexRobots } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Propose a Topic",
  description: "Submit a proposal for a new dialogue topic on Anekanta.",
  robots: noIndexRobots,
};

export default async function ProposePage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    redirect("/login");
  }

  return (
    <main className="max-w-[680px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Propose a Topic
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-4">
        Start a new dialogue
      </h1>

      <p className="text-warm-grey text-base mb-12">
        Any Drashta can suggest a topic. Your proposal is sent to all admins.
        An admin will pick it up and assign a Sutradhar before it goes live.
        Include a clear central question, a topic description, and a short topic
        synthesis that helps people choose a lens.
      </p>

      <ProposeForm />
    </main>
  );
}

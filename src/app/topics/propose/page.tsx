import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ProposeForm } from "./propose-form";

export const metadata = {
  title: "Propose a Topic — Anekanta",
  description: "Submit a proposal for a new dialogue topic on Anekanta.",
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
        A topic proposal is reviewed by the Anekanta team before it goes live.
        Strong proposals have a clear central question and a thoughtful rationale.
      </p>

      <ProposeForm />
    </main>
  );
}

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import SutradharApplicationForm from "./application-form";

export default async function ApplySutradharPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Check if already applied
  const { data: existing } = await supabase
    .from("sutradhar_applications")
    .select("id, status")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  return (
    <div className="mx-auto max-w-[640px] px-6 py-16 md:py-24">
      <h1 className="font-serif text-3xl font-semibold">Become a Sutradhar</h1>
      <p className="mt-3 text-sm text-warm-grey leading-relaxed max-w-prose">
        A Sutradhar is not merely a moderator. The Sutradhar is the curator, guide,
        framer, and synthesizer of a topic. Tell us the subject you want to curate
        and suggest a topic you would lead. Admins will review your application
        and notify you of their decision.
      </p>

      {existing ? (
        <div className="mt-8 border-t border-charcoal/10 pt-6">
          <p className="text-sm text-charcoal">
            You have a {existing.status} application.
          </p>
          {existing.status === "pending" && (
            <p className="mt-2 text-sm text-warm-grey">
              Your application is under review. We will notify you when a decision is made.
            </p>
          )}
          {existing.status === "approved" && (
            <p className="mt-2 text-sm text-teal">
              You are an approved Sutradhar. Visit your dashboard to manage topics.
            </p>
          )}
          {existing.status === "rejected" && (
            <p className="mt-2 text-sm text-warm-grey">
              Your previous application was not approved. You may apply again.
            </p>
          )}
        </div>
      ) : null}

      {(!existing || existing.status === "rejected") && (
        <SutradharApplicationForm />
      )}
    </div>
  );
}

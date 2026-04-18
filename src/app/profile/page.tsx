import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ProfileForm from "./profile-form";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  return (
    <div className="mx-auto max-w-[640px] px-6 py-16 md:py-24">
      <h1 className="font-serif text-3xl font-semibold">Your Profile</h1>
      <p className="mt-2 text-sm text-warm-grey">
        Role: {profile.global_role}
      </p>
      <ProfileForm profile={profile} />
    </div>
  );
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { claimSutradharInvitation } from "@/lib/actions/invitations";

export async function signInWithEmail(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const inviteToken = (formData.get("invite") as string | null)?.trim() || null;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  await claimSutradharInvitation(inviteToken);

  const { data: userData } = await supabase.auth.getUser();
  if (userData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("global_role")
      .eq("id", userData.user.id)
      .single();

    if (profile?.global_role === "sutradhar" || profile?.global_role === "admin") {
      redirect("/sutradhar/dashboard");
    }
  }

  redirect("/");
}

export async function signUpWithEmail(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const inviteToken = (formData.get("invite") as string | null)?.trim() || null;

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Profile trigger may run asynchronously; brief retry helps claim find the email
  for (let attempt = 0; attempt < 3; attempt++) {
    const claim = await claimSutradharInvitation(inviteToken);
    if (claim.ok) break;
    await new Promise((r) => setTimeout(r, 300));
  }

  const { data: userData } = await supabase.auth.getUser();
  if (userData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("global_role")
      .eq("id", userData.user.id)
      .single();

    if (profile?.global_role === "sutradhar" || profile?.global_role === "admin") {
      redirect("/sutradhar/dashboard");
    }
  }

  redirect("/profile");
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.url) {
    redirect(data.url);
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

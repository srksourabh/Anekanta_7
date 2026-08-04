"use server";

import { createClient } from "@/lib/supabase/server";

export async function claimSutradharInvitation(
  inviteToken?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, error: "Not authenticated" };
  }

  const { data, error } = await supabase.rpc("claim_sutradhar_invitation", {
    invite_token: inviteToken?.trim() || null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const result = data as { ok?: boolean; error?: string } | null;
  if (!result?.ok) {
    // No pending invite is not a hard failure for ordinary logins
    return { ok: false, error: result?.error ?? "No pending invitation" };
  }

  return { ok: true };
}

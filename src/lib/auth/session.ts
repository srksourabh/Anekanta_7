import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { GlobalRole } from "@/lib/types/roles";

export type SessionProfile = {
  id: string;
  name: string | null;
  global_role: GlobalRole;
};

/**
 * Request-scoped auth + profile lookup. Dedupes Navbar, layouts, and pages
 * that would otherwise each call getUser() + profiles in the same render.
 */
export const getSessionProfile = cache(async (): Promise<{
  userId: string | null;
  profile: SessionProfile | null;
}> => {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      return { userId: null, profile: null };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, name, global_role")
      .eq("id", userData.user.id)
      .single();

    if (!profile) {
      return { userId: userData.user.id, profile: null };
    }

    return {
      userId: userData.user.id,
      profile: {
        id: profile.id as string,
        name: (profile.name as string | null) ?? null,
        global_role: profile.global_role as GlobalRole,
      },
    };
  } catch {
    return { userId: null, profile: null };
  }
});

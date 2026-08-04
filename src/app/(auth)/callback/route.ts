import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { claimSutradharInvitation } from "@/lib/actions/invitations";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const invite = searchParams.get("invite");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      await claimSutradharInvitation(invite);

      if (next) {
        return NextResponse.redirect(new URL(next, origin));
      }

      // All roles land on Drashta Dashboard; Zone links remain in nav
      return NextResponse.redirect(new URL("/dashboard", origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth_failed", origin));
}

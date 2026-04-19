import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // If caller specified a destination, use it
      if (next) {
        return NextResponse.redirect(new URL(next, origin));
      }

      // Otherwise, redirect based on role
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("global_role")
          .eq("id", userData.user.id)
          .single();

        const role = profile?.global_role as string | undefined;

        if (role === "admin") {
          return NextResponse.redirect(new URL("/admin", origin));
        }
        if (role === "sutradhar") {
          return NextResponse.redirect(new URL("/sutradhar/dashboard", origin));
        }
      }

      // Default for regular users
      return NextResponse.redirect(new URL("/profile", origin));
    }
  }

  // Auth failed — redirect to login with error hint
  return NextResponse.redirect(new URL("/login?error=auth_failed", origin));
}

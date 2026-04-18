import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar } from "@/lib/types/roles";
import type { GlobalRole } from "@/lib/types/roles";
import MobileMenu from "./mobile-menu";

export default async function Navbar() {
  let user = null;
  let showDashboard = false;
  let showAdmin = false;

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data.user;

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("global_role")
        .eq("id", user.id)
        .single();

      showDashboard = !!profile && isSutradhar(profile.global_role as GlobalRole);
      showAdmin = !!profile && (profile.global_role as GlobalRole) === "admin";
    }
  } catch {
    // Supabase unavailable — render as logged out
  }

  return (
    <header className="h-16 border-b border-charcoal/10">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-6 md:px-8 lg:px-16">
        <Link
          href="/"
          className="font-serif text-xl font-semibold text-charcoal"
        >
          Anekanta
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link
            href="/topics"
            className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
          >
            Topics
          </Link>
          <Link
            href="/topics/propose"
            className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
          >
            Propose a Topic
          </Link>
          {showDashboard && (
            <Link
              href="/sutradhar/dashboard"
              className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
            >
              Dashboard
            </Link>
          )}
          {showAdmin && (
            <Link
              href="/admin"
              className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
            >
              Admin
            </Link>
          )}
          {user ? (
            <Link
              href="/profile"
              className="text-sm text-teal transition-colors duration-300 hover:text-charcoal"
            >
              Profile
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-sm text-teal transition-colors duration-300 hover:text-charcoal"
            >
              Sign In
            </Link>
          )}
        </nav>

        <MobileMenu
          isLoggedIn={!!user}
          showDashboard={showDashboard}
          showAdmin={showAdmin}
        />
      </div>
    </header>
  );
}

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar, canAccessAdminPanel } from "@/lib/types/roles";
import type { GlobalRole } from "@/lib/types/roles";
import { Logo } from "@/components/ui/logo";
import { HeaderControls } from "./header-controls";
import MobileMenu from "./mobile-menu";

export default async function Navbar() {
  let isLoggedIn = false;
  let showDashboard = false;
  let showAdmin = false;
  let userName: string | null = null;

  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();

    if (userData.user) {
      isLoggedIn = true;

      const { data: profile } = await supabase
        .from("profiles")
        .select("name, global_role")
        .eq("id", userData.user.id)
        .single();

      if (profile) {
        userName = profile.name as string;
        const role = profile.global_role as GlobalRole;
        showDashboard = isSutradhar(role);
        showAdmin = canAccessAdminPanel(role);
      }
    }
  } catch {
    // Supabase unavailable — show unauthenticated navbar
  }

  return (
    <header className="h-16 border-b border-charcoal/10">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-6 md:px-8 lg:px-16">
        <Link href="/" className="transition-opacity duration-300 hover:opacity-80">
          <Logo variant="full" size={30} />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link
            href="/how-it-works"
            className="text-sm text-warm-grey transition-colors duration-300 hover:text-charcoal"
          >
            How It Works
          </Link>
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
          <HeaderControls />
          {isLoggedIn ? (
            <Link
              href="/profile"
              className="text-sm text-teal transition-colors duration-300 hover:text-charcoal"
            >
              {userName ?? "Profile"}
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
          isLoggedIn={isLoggedIn}
          showDashboard={showDashboard}
          showAdmin={showAdmin}
        />
      </div>
    </header>
  );
}

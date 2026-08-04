import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar, canAccessAdminPanel } from "@/lib/types/roles";
import type { GlobalRole } from "@/lib/types/roles";
import { Logo } from "@/components/ui/logo";
import { HeaderControls } from "./header-controls";
import { NavLinks, AuthLink } from "./nav-links";
import MobileMenu from "./mobile-menu";
import { FloatingNavShell } from "./floating-nav-shell";
import { NotificationBell } from "./notification-bell";

export default async function Navbar() {
  let isLoggedIn = false;
  let showMyDashboard = false;
  let showSutradharZone = false;
  let showAdmin = false;
  let userName: string | null = null;

  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();

    if (userData.user) {
      isLoggedIn = true;
      showMyDashboard = true;

      const { data: profile } = await supabase
        .from("profiles")
        .select("name, global_role")
        .eq("id", userData.user.id)
        .single();

      if (profile) {
        userName = profile.name as string;
        const role = profile.global_role as GlobalRole;
        showSutradharZone = isSutradhar(role);
        showAdmin = canAccessAdminPanel(role);
      }
    }
  } catch {
    // Supabase unavailable — show unauthenticated navbar
  }

  return (
    <FloatingNavShell>
      <Link
        href="/"
        className="shrink-0 transition-opacity duration-300 hover:opacity-80"
      >
        <Logo variant="full" size={28} />
      </Link>

      {/* Primary links — shown from lg so they stay on one clear row */}
      <nav
        className="hidden min-w-0 flex-1 items-center justify-center gap-x-5 xl:gap-x-7 lg:flex"
        aria-label="Primary"
      >
        <NavLinks
          showMyDashboard={showMyDashboard}
          showSutradharZone={showSutradharZone}
          showAdmin={showAdmin}
        />
      </nav>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 sm:gap-3 lg:flex">
          <HeaderControls />
          {isLoggedIn && <NotificationBell />}
          <AuthLink isLoggedIn={isLoggedIn} userName={userName} />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {isLoggedIn && <NotificationBell />}
          <MobileMenu
            isLoggedIn={isLoggedIn}
            showMyDashboard={showMyDashboard}
            showSutradharZone={showSutradharZone}
            showAdmin={showAdmin}
          />
        </div>
      </div>
    </FloatingNavShell>
  );
}

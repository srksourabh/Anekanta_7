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
      <Link href="/" className="transition-opacity duration-300 hover:opacity-80 shrink-0">
        <Logo variant="full" size={28} />
      </Link>

      <nav className="hidden items-center gap-6 lg:gap-8 md:flex">
        <NavLinks
          showMyDashboard={showMyDashboard}
          showSutradharZone={showSutradharZone}
          showAdmin={showAdmin}
        />
        <HeaderControls />
        {isLoggedIn && <NotificationBell />}
        <AuthLink isLoggedIn={isLoggedIn} userName={userName} />
      </nav>

      <div className="flex items-center gap-2 md:hidden">
        {isLoggedIn && <NotificationBell />}
        <MobileMenu
          isLoggedIn={isLoggedIn}
          showMyDashboard={showMyDashboard}
          showSutradharZone={showSutradharZone}
          showAdmin={showAdmin}
        />
      </div>
    </FloatingNavShell>
  );
}

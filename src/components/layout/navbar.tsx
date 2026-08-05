import Link from "next/link";
import { getSessionProfile } from "@/lib/auth/session";
import { isSutradhar, canAccessAdminPanel } from "@/lib/types/roles";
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

  const { userId, profile } = await getSessionProfile();

  if (userId) {
    isLoggedIn = true;
    showMyDashboard = true;

    if (profile) {
      userName = profile.name;
      showSutradharZone = isSutradhar(profile.global_role);
      showAdmin = canAccessAdminPanel(profile.global_role);
    }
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
        {/* Single NotificationBell — CSS toggles visibility; avoid dual mounts/polling */}
        {isLoggedIn && (
          <div className="order-first lg:order-none">
            <NotificationBell />
          </div>
        )}

        <div className="hidden items-center gap-2 sm:gap-3 lg:flex">
          <HeaderControls />
          <AuthLink isLoggedIn={isLoggedIn} userName={userName} />
        </div>

        <div className="lg:hidden">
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

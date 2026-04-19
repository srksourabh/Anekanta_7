import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar, canAccessAdminPanel } from "@/lib/types/roles";
import type { GlobalRole } from "@/lib/types/roles";
import { Logo } from "@/components/ui/logo";
import { HeaderControls } from "./header-controls";
import { NavLinks, AuthLink } from "./nav-links";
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
          <NavLinks
            showDashboard={showDashboard}
            showAdmin={showAdmin}
            isLoggedIn={isLoggedIn}
            userName={userName}
          />
          <HeaderControls />
          <AuthLink isLoggedIn={isLoggedIn} userName={userName} />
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

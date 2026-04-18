import Link from "next/link";
import MobileMenu from "./mobile-menu";

export default function Navbar() {
  // Simplified navbar — no Supabase call to prevent page hanging
  // Auth-dependent links (Profile, Dashboard, Admin) will show once
  // the user navigates to those pages directly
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
          <Link
            href="/login"
            className="text-sm text-teal transition-colors duration-300 hover:text-charcoal"
          >
            Sign In
          </Link>
        </nav>

        <MobileMenu
          isLoggedIn={false}
          showDashboard={false}
          showAdmin={false}
        />
      </div>
    </header>
  );
}

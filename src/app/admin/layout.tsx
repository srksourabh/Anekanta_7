import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getSessionProfile } from "@/lib/auth/session";
import { noIndexRobots } from "@/lib/seo";

export const metadata: Metadata = {
  robots: noIndexRobots,
};

const navItems = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/applications", label: "Sutradhars" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/topics", label: "Topics" },
  { href: "/admin/activity", label: "Activity" },
  { href: "/admin/moderation", label: "Moderation" },
  { href: "/admin/settings", label: "Settings" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId, profile } = await getSessionProfile();

  if (!userId) redirect("/login");
  if (!profile || profile.global_role !== "admin") redirect("/");

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col md:flex-row">
      <nav className="w-full border-b border-charcoal/10 bg-charcoal md:w-56 md:border-b-0 md:border-r">
        <div className="flex gap-1 overflow-x-auto px-4 py-3 md:flex-col md:px-0 md:py-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap px-4 py-2 text-xs font-medium uppercase tracking-[0.2em] text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
      <div className="flex-1 bg-alabaster px-6 py-8 md:px-12 md:py-10">
        {children}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="border-t border-charcoal/10 bg-charcoal text-alabaster">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-6 py-16 md:flex-row md:items-start md:justify-between md:px-8 lg:px-16">
        <div>
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt=""
              width={28}
              height={28}
              className="object-contain invert"
            />
            <p className="font-serif text-xl font-semibold">Anekanta</p>
          </div>
          <p className="mt-2 text-sm text-alabaster/60">
            Structured dialogue across seven viewpoints
          </p>
        </div>

        <nav className="flex flex-col gap-3">
          <Link
            href="/topics"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            Explore Topics
          </Link>
          <Link
            href="/topics/propose"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            Propose a Topic
          </Link>
          <Link
            href="/sutradhar"
            className="text-sm text-alabaster/60 transition-colors duration-300 hover:text-alabaster"
          >
            Become a Sutradhar
          </Link>
        </nav>
      </div>
    </footer>
  );
}

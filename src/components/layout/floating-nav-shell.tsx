"use client";

import { useEffect, useState, type ReactNode } from "react";

interface FloatingNavShellProps {
  children: ReactNode;
}

/**
 * Fixed floating glass bar with elastic compress on scroll.
 */
export function FloatingNavShell({ children }: FloatingNavShellProps) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    let ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setCompact(window.scrollY > 24);
        ticking = false;
      });
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Spacer so page content clears the fixed nav */}
      <div
        className={`pointer-events-none shrink-0 transition-[height] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] ${
          compact ? "h-[4.5rem]" : "h-[5.5rem]"
        }`}
        aria-hidden
      />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6 md:pt-4">
        <header
          className={[
            "floating-nav pointer-events-auto mx-auto flex max-w-[1280px] items-center justify-between gap-3 md:gap-4",
            "border border-white/40 bg-alabaster/55 shadow-[0_8px_32px_rgba(26,26,26,0.08)]",
            "backdrop-blur-xl backdrop-saturate-150",
            "dark:border-white/10 dark:bg-charcoal/45 dark:shadow-[0_8px_32px_rgba(0,0,0,0.35)]",
            "transition-[transform,padding,min-height,box-shadow] duration-500",
            "ease-[cubic-bezier(0.34,1.4,0.64,1)]",
            "hover:scale-[1.01] hover:shadow-[0_12px_40px_rgba(26,26,26,0.12)]",
            "dark:hover:shadow-[0_12px_40px_rgba(0,0,0,0.45)]",
            compact
              ? "min-h-12 px-4 py-2 md:px-6 scale-[0.985]"
              : "min-h-14 px-5 py-3 md:px-8 scale-100",
          ].join(" ")}
        >
          {children}
        </header>
      </div>
    </>
  );
}

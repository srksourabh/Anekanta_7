"use client";

import { usePreferences } from "@/components/providers/preferences-provider";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { Sun, Moon, Monitor, Minus, Plus } from "lucide-react";

const FONT_SIZES = ["base", "lg", "xl"] as const;

export function HeaderControls() {
  const { locale, theme, fontSize, setLocale, setTheme, setFontSize } =
    usePreferences();

  function cycleTheme() {
    const order = ["light", "dark", "system"] as const;
    const idx = order.indexOf(theme);
    setTheme(order[(idx + 1) % order.length]);
  }

  function cycleFontUp() {
    const idx = FONT_SIZES.indexOf(fontSize);
    if (idx < FONT_SIZES.length - 1) {
      setFontSize(FONT_SIZES[idx + 1]);
    }
  }

  function cycleFontDown() {
    const idx = FONT_SIZES.indexOf(fontSize);
    if (idx > 0) {
      setFontSize(FONT_SIZES[idx - 1]);
    }
  }

  const themeIcon =
    theme === "light" ? (
      <Sun size={14} />
    ) : theme === "dark" ? (
      <Moon size={14} />
    ) : (
      <Monitor size={14} />
    );

  const themeLabel =
    theme === "light" ? "Light" : theme === "dark" ? "Dark" : "System";

  return (
    <div className="flex items-center gap-1">
      <InstallPrompt />

      {/* Language toggle */}
      <button
        type="button"
        onClick={() => {
          const next = locale === "en" ? "bn" : "en";
          setLocale(next);
        }}
        className="flex items-center gap-0 border border-charcoal/20 dark:border-alabaster/20 text-[11px] font-medium tracking-wide transition-colors duration-200 cursor-pointer"
        aria-label={`Switch to ${locale === "en" ? "Bengali" : "English"}`}
        title={`Switch to ${locale === "en" ? "Bengali" : "English"}`}
      >
        <span
          className={`px-1.5 py-1 ${
            locale === "en"
              ? "bg-charcoal text-alabaster dark:bg-alabaster dark:text-charcoal"
              : "text-warm-grey dark:text-alabaster/60"
          }`}
        >
          EN
        </span>
        <span
          className={`px-1.5 py-1 ${
            locale === "bn"
              ? "bg-charcoal text-alabaster dark:bg-alabaster dark:text-charcoal"
              : "text-warm-grey dark:text-alabaster/60"
          }`}
        >
          বাং
        </span>
      </button>

      {/* Theme cycle */}
      <button
        type="button"
        onClick={cycleTheme}
        className="flex items-center gap-1 border border-charcoal/20 dark:border-alabaster/20 px-2 py-1 text-[11px] text-warm-grey dark:text-alabaster/60 transition-colors duration-200 hover:text-charcoal dark:hover:text-alabaster cursor-pointer"
        aria-label={`Theme: ${themeLabel}. Click to cycle.`}
        title={`Theme: ${themeLabel}`}
      >
        {themeIcon}
      </button>

      {/* Font size */}
      <div className="flex items-center border border-charcoal/20 dark:border-alabaster/20">
        <button
          onClick={cycleFontDown}
          disabled={fontSize === "base"}
          className="px-1.5 py-1 text-warm-grey dark:text-alabaster/60 transition-colors duration-200 hover:text-charcoal dark:hover:text-alabaster disabled:opacity-30"
          aria-label="Decrease font size"
          title="Smaller text"
        >
          <Minus size={12} />
        </button>
        <span className="text-[11px] font-medium text-warm-grey dark:text-alabaster/60 px-0.5">
          A
        </span>
        <button
          onClick={cycleFontUp}
          disabled={fontSize === "xl"}
          className="px-1.5 py-1 text-warm-grey dark:text-alabaster/60 transition-colors duration-200 hover:text-charcoal dark:hover:text-alabaster disabled:opacity-30"
          aria-label="Increase font size"
          title="Larger text"
        >
          <Plus size={12} />
        </button>
      </div>
    </div>
  );
}

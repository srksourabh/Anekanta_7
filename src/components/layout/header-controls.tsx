"use client";

import { usePreferences } from "@/components/providers/preferences-provider";
import { LOCALES, type Locale } from "@/lib/i18n";
import {
  FONT_BN_OPTIONS,
  FONT_EN_OPTIONS,
  type FontBn,
  type FontEn,
} from "@/lib/fonts";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { Sun, Moon, Monitor, Minus, Plus, Type } from "lucide-react";

const FONT_SIZES = ["base", "lg", "xl"] as const;

const LOCALE_LABEL: Record<Locale, string> = {
  en: "EN",
  bn: "বাং",
};

const LOCALE_NAME: Record<Locale, string> = {
  en: "English",
  bn: "Bengali",
};

export function HeaderControls() {
  const {
    locale,
    theme,
    fontSize,
    fontEn,
    fontBn,
    setLocale,
    setTheme,
    setFontSize,
    setFontEn,
    setFontBn,
  } = usePreferences();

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

  function cycleFontFamily() {
    if (locale === "bn") {
      const idx = FONT_BN_OPTIONS.findIndex((o) => o.id === fontBn);
      const next = FONT_BN_OPTIONS[(idx + 1) % FONT_BN_OPTIONS.length];
      setFontBn(next.id as FontBn);
    } else {
      const idx = FONT_EN_OPTIONS.findIndex((o) => o.id === fontEn);
      const next = FONT_EN_OPTIONS[(idx + 1) % FONT_EN_OPTIONS.length];
      setFontEn(next.id as FontEn);
    }
  }

  const activeFontLabel =
    locale === "bn"
      ? FONT_BN_OPTIONS.find((o) => o.id === fontBn)?.label ?? "Font"
      : FONT_EN_OPTIONS.find((o) => o.id === fontEn)?.label ?? "Font";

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

      <div
        className="nav-chip flex items-center border border-charcoal/20 dark:border-alabaster/20 text-[11px] font-medium tracking-wide overflow-hidden"
        role="group"
        aria-label="Language"
      >
        {LOCALES.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            className={`px-1.5 py-1 cursor-pointer transition-colors duration-200 ${
              locale === code
                ? "bg-charcoal text-alabaster dark:bg-alabaster dark:text-charcoal"
                : "text-warm-grey dark:text-alabaster/60 hover:text-charcoal dark:hover:text-alabaster"
            }`}
            aria-pressed={locale === code}
            aria-label={LOCALE_NAME[code]}
            title={LOCALE_NAME[code]}
          >
            {LOCALE_LABEL[code]}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={cycleTheme}
        className="nav-chip flex items-center gap-1 border border-charcoal/20 dark:border-alabaster/20 px-2 py-1 text-[11px] text-warm-grey dark:text-alabaster/60 transition-colors duration-200 hover:text-charcoal dark:hover:text-alabaster cursor-pointer"
        aria-label={`Theme: ${themeLabel}. Click to cycle.`}
        title={`Theme: ${themeLabel}`}
      >
        {themeIcon}
      </button>

      <button
        type="button"
        onClick={cycleFontFamily}
        className="nav-chip flex items-center gap-1 border border-charcoal/20 dark:border-alabaster/20 px-2 py-1 text-[11px] text-warm-grey dark:text-alabaster/60 transition-colors duration-200 hover:text-charcoal dark:hover:text-alabaster cursor-pointer max-w-[9rem]"
        aria-label={`Contribution font: ${activeFontLabel}. Click to cycle.`}
        title={`Contribution font: ${activeFontLabel}`}
      >
        <Type size={12} />
        <span className="truncate">{activeFontLabel.split(" ")[0]}</span>
      </button>

      <div className="nav-chip flex items-center border border-charcoal/20 dark:border-alabaster/20 overflow-hidden">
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

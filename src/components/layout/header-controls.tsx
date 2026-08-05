"use client";

import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { LOCALES, type Locale } from "@/lib/i18n";
import {
  FONT_BN_OPTIONS,
  FONT_EN_OPTIONS,
  type FontBn,
  type FontEn,
} from "@/lib/fonts";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { Sun, Moon, Monitor, Minus, Plus, Type, Settings2 } from "lucide-react";

const FONT_SIZES = ["base", "lg", "xl"] as const;

const LOCALE_LABEL: Record<Locale, string> = {
  en: "EN",
  bn: "বাং",
};

const LOCALE_NAME: Record<Locale, string> = {
  en: "English",
  bn: "Bengali",
};

/** Compact preferences panel — keeps the main nav free of control chips. */
export function HeaderControls({ variant = "dropdown" }: { variant?: "dropdown" | "stack" }) {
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
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function cycleTheme() {
    const order = ["light", "dark", "system"] as const;
    const idx = order.indexOf(theme);
    setTheme(order[(idx + 1) % order.length]);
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

  const panel = (
    <div className={variant === "stack" ? "flex flex-col gap-3" : "flex flex-col gap-3 p-3"}>
      <InstallPrompt />

      <div>
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
          Language
        </p>
        <div
          className="nav-chip inline-flex items-center overflow-hidden border border-charcoal/20 text-[11px] font-medium tracking-wide dark:border-alabaster/20"
          role="group"
          aria-label="Language"
        >
          {LOCALES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLocale(code)}
              className={`cursor-pointer px-2.5 py-1.5 transition-colors duration-200 ${
                locale === code
                  ? "bg-charcoal text-alabaster dark:bg-alabaster dark:text-charcoal"
                  : "text-warm-grey hover:text-charcoal dark:text-alabaster/60 dark:hover:text-alabaster"
              }`}
              aria-pressed={locale === code}
              aria-label={LOCALE_NAME[code]}
              title={LOCALE_NAME[code]}
            >
              {LOCALE_LABEL[code]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={cycleTheme}
          className="nav-chip inline-flex cursor-pointer items-center gap-1.5 border border-charcoal/20 px-2.5 py-1.5 text-[11px] text-warm-grey transition-colors duration-200 hover:text-charcoal dark:border-alabaster/20 dark:text-alabaster/60 dark:hover:text-alabaster"
          aria-label={`Theme: ${themeLabel}. Click to cycle.`}
          title={`Theme: ${themeLabel}`}
        >
          {themeIcon}
          <span>{themeLabel}</span>
        </button>

        <button
          type="button"
          onClick={cycleFontFamily}
          className="nav-chip inline-flex max-w-[11rem] cursor-pointer items-center gap-1.5 border border-charcoal/20 px-2.5 py-1.5 text-[11px] text-warm-grey transition-colors duration-200 hover:text-charcoal dark:border-alabaster/20 dark:text-alabaster/60 dark:hover:text-alabaster"
          aria-label={`Contribution font: ${activeFontLabel}. Click to cycle.`}
          title={`Contribution font: ${activeFontLabel}`}
        >
          <Type size={12} />
          <span className="truncate">{activeFontLabel}</span>
        </button>
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-warm-grey">
          Text size
        </p>
        <div className="nav-chip inline-flex items-center overflow-hidden border border-charcoal/20 dark:border-alabaster/20">
          <button
            type="button"
            onClick={() => {
              const idx = FONT_SIZES.indexOf(fontSize);
              if (idx > 0) setFontSize(FONT_SIZES[idx - 1]);
            }}
            disabled={fontSize === "base"}
            className="px-2 py-1.5 text-warm-grey transition-colors duration-200 hover:text-charcoal disabled:opacity-30 dark:text-alabaster/60 dark:hover:text-alabaster"
            aria-label="Decrease font size"
            title="Smaller text"
          >
            <Minus size={12} />
          </button>
          <span className="px-1 text-[11px] font-medium text-warm-grey dark:text-alabaster/60">
            A
          </span>
          <button
            type="button"
            onClick={() => {
              const idx = FONT_SIZES.indexOf(fontSize);
              if (idx < FONT_SIZES.length - 1) setFontSize(FONT_SIZES[idx + 1]);
            }}
            disabled={fontSize === "xl"}
            className="px-2 py-1.5 text-warm-grey transition-colors duration-200 hover:text-charcoal disabled:opacity-30 dark:text-alabaster/60 dark:hover:text-alabaster"
            aria-label="Increase font size"
            title="Larger text"
          >
            <Plus size={12} />
          </button>
        </div>
      </div>
    </div>
  );

  if (variant === "stack") {
    return panel;
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="nav-chip inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-charcoal/20 text-warm-grey transition-colors duration-200 hover:text-charcoal dark:border-alabaster/20 dark:text-alabaster/60 dark:hover:text-alabaster"
        aria-label="Display preferences"
        aria-expanded={open}
        title="Display preferences"
      >
        <Settings2 size={15} />
      </button>
      {open && (
        <div className="floating-nav-panel absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 border border-charcoal/10 bg-[#F9F8F6] shadow-[0_16px_48px_rgba(26,26,26,0.18)] dark:border-white/15 dark:bg-[#1E1D1B] dark:shadow-[0_16px_48px_rgba(0,0,0,0.55)]">
          {panel}
        </div>
      )}
    </div>
  );
}

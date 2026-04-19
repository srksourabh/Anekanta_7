"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { Locale } from "@/lib/i18n";

type Theme = "light" | "dark" | "system";
type FontSize = "base" | "lg" | "xl";

interface Preferences {
  locale: Locale;
  theme: Theme;
  fontSize: FontSize;
  setLocale: (l: Locale) => void;
  setTheme: (t: Theme) => void;
  setFontSize: (f: FontSize) => void;
}

const PreferencesContext = createContext<Preferences>({
  locale: "en",
  theme: "system",
  fontSize: "base",
  setLocale: () => {},
  setTheme: () => {},
  setFontSize: () => {},
});

export function usePreferences() {
  return useContext(PreferencesContext);
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded — ignore
  }
}

function applyThemeClass(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else if (theme === "light") {
    root.classList.remove("dark");
  } else {
    // system
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.classList.toggle("dark", prefersDark);
  }
}

function applyFontClass(fontSize: FontSize) {
  const root = document.documentElement;
  root.classList.remove("font-lg", "font-xl");
  if (fontSize !== "base") {
    root.classList.add(`font-${fontSize}`);
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [theme, setThemeState] = useState<Theme>("system");
  const [fontSize, setFontSizeState] = useState<FontSize>("base");
  const [mounted, setMounted] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const savedLocale = readStorage<Locale>("anekanta-locale", "en");
    const savedTheme = readStorage<Theme>("anekanta-theme", "system");
    const savedFontSize = readStorage<FontSize>("anekanta-font-size", "base");

    setLocaleState(savedLocale);
    setThemeState(savedTheme);
    setFontSizeState(savedFontSize);

    applyThemeClass(savedTheme);
    applyFontClass(savedFontSize);

    // Set lang attribute for accessibility
    document.documentElement.lang = savedLocale === "bn" ? "bn" : "en";

    setMounted(true);
  }, []);

  // Listen for system theme changes when theme is "system"
  useEffect(() => {
    if (!mounted || theme !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyThemeClass("system");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme, mounted]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    writeStorage("anekanta-locale", l);
    document.documentElement.lang = l === "bn" ? "bn" : "en";
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    writeStorage("anekanta-theme", t);
    applyThemeClass(t);
  }, []);

  const setFontSize = useCallback((f: FontSize) => {
    setFontSizeState(f);
    writeStorage("anekanta-font-size", f);
    applyFontClass(f);
  }, []);

  return (
    <PreferencesContext.Provider
      value={{ locale, theme, fontSize, setLocale, setTheme, setFontSize }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

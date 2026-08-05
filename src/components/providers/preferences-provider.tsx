"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import {
  getLocale,
  localeLangAttr,
  type Locale,
} from "@/lib/i18n";
import {
  isFontBn,
  isFontEn,
  resolveFontCssVar,
  type FontBn,
  type FontEn,
} from "@/lib/fonts";

type Theme = "light" | "dark" | "system";
type FontSize = "base" | "lg" | "xl";

interface Preferences {
  locale: Locale;
  theme: Theme;
  fontSize: FontSize;
  fontEn: FontEn;
  fontBn: FontBn;
  setLocale: (l: Locale) => void;
  setTheme: (t: Theme) => void;
  setFontSize: (f: FontSize) => void;
  setFontEn: (f: FontEn) => void;
  setFontBn: (f: FontBn) => void;
}

const PreferencesContext = createContext<Preferences>({
  locale: "en",
  theme: "system",
  fontSize: "base",
  fontEn: "ibm-plex",
  fontBn: "noto-sans",
  setLocale: () => {},
  setTheme: () => {},
  setFontSize: () => {},
  setFontEn: () => {},
  setFontBn: () => {},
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

function applyContentFontFamily(locale: Locale, fontEn: FontEn, fontBn: FontBn) {
  const family = resolveFontCssVar(locale, fontEn, fontBn);
  const root = document.documentElement;
  // Content/contributions/papers only — do not override site chrome fonts
  root.style.setProperty("--font-content", family);
  root.style.removeProperty("--font-sans");
  root.style.removeProperty("--font-serif");
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [theme, setThemeState] = useState<Theme>("system");
  const [fontSize, setFontSizeState] = useState<FontSize>("base");
  const [fontEn, setFontEnState] = useState<FontEn>("ibm-plex");
  const [fontBn, setFontBnState] = useState<FontBn>("noto-sans");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedLocale = getLocale(readStorage<string>("anekanta-locale", "en"));
    const savedTheme = readStorage<Theme>("anekanta-theme", "system");
    const savedFontSize = readStorage<FontSize>("anekanta-font-size", "base");
    const rawFontEn = readStorage<string>("anekanta-font-en", "ibm-plex");
    const rawFontBn = readStorage<string>("anekanta-font-bn", "noto-sans");
    const savedFontEn: FontEn = isFontEn(rawFontEn) ? rawFontEn : "ibm-plex";
    const savedFontBn: FontBn = isFontBn(rawFontBn) ? rawFontBn : "noto-sans";

    setLocaleState(savedLocale);
    setThemeState(savedTheme);
    setFontSizeState(savedFontSize);
    setFontEnState(savedFontEn);
    setFontBnState(savedFontBn);

    applyThemeClass(savedTheme);
    applyFontClass(savedFontSize);
    applyContentFontFamily(savedLocale, savedFontEn, savedFontBn);
    document.documentElement.lang = localeLangAttr(savedLocale);

    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || theme !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyThemeClass("system");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme, mounted]);

  const setLocale = useCallback(
    (l: Locale) => {
      setLocaleState(l);
      writeStorage("anekanta-locale", l);
      document.documentElement.lang = localeLangAttr(l);
      applyContentFontFamily(l, fontEn, fontBn);
    },
    [fontEn, fontBn],
  );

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

  const setFontEn = useCallback(
    (f: FontEn) => {
      setFontEnState(f);
      writeStorage("anekanta-font-en", f);
      applyContentFontFamily(locale, f, fontBn);
    },
    [locale, fontBn],
  );

  const setFontBn = useCallback(
    (f: FontBn) => {
      setFontBnState(f);
      writeStorage("anekanta-font-bn", f);
      applyContentFontFamily(locale, fontEn, f);
    },
    [locale, fontEn],
  );

  const value = useMemo(
    () => ({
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
    }),
    [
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
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

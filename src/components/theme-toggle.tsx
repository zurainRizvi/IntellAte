"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { THEME_KEY, type Theme } from "@/lib/boot-script";

const THEME_COLORS: Record<Theme, string> = { dark: "#000000", light: "#f6f0e6" };

function readTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

/** Applies a theme to <html>, persists it, and keeps the browser chrome colour in step. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = THEME_COLORS[theme];
  window.dispatchEvent(new CustomEvent("intellate:theme", { detail: theme }));
}

/** Subscribes to theme changes made anywhere on the page (e.g. other toggles or embeds). */
export function useTheme(): Theme | null {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(readTheme());
    const onChange = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener("intellate:theme", onChange);
    return () => window.removeEventListener("intellate:theme", onChange);
  }, []);
  return theme;
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const next: Theme = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      onClick={() => applyTheme(next)}
      aria-label={theme ? `Switch to ${next} mode` : "Toggle colour theme"}
      title={theme ? `Switch to ${next} mode` : undefined}
    >
      <Sun className="theme-toggle-sun" aria-hidden="true" size={17} strokeWidth={1.6} />
      <Moon className="theme-toggle-moon" aria-hidden="true" size={17} strokeWidth={1.6} />
    </button>
  );
}

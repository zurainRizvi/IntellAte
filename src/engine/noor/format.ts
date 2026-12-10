import type { CardConfig, CardEvent, EventKind } from "@/engine/schema";
import type { Locale } from "./i18n";

/** Noon local time on an ISO date, so the calendar day never shifts with time zones. */
export function eventDate(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

const URDU_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function localDigits(value: string | number, locale: Locale): string {
  const s = String(value);
  return locale === "ur" ? s.replace(/\d/g, (d) => URDU_DIGITS[Number(d)]) : s;
}

export function monthName(iso: string, locale: Locale, style: "long" | "short" = "long"): string {
  const d = eventDate(iso);
  return locale === "ur" ? d.toLocaleString("ur-PK", { month: "long" }) : d.toLocaleString("en-GB", { month: style });
}

/** "31 October 2027" / "۳۱ اکتوبر ۲۰۲۷". */
export function longDate(iso: string, locale: Locale): string {
  const d = eventDate(iso);
  return `${localDigits(d.getDate(), locale)} ${monthName(iso, locale)} ${localDigits(d.getFullYear(), locale)}`;
}

/** "Mehndi (18 Nov)" style short label. */
export function shortDate(iso: string, locale: Locale): string {
  const d = eventDate(iso);
  return locale === "ur"
    ? `${localDigits(d.getDate(), "ur")} ${monthName(iso, "ur")}`
    : `${d.getDate()} ${monthName(iso, "en", "short")}`;
}

const WEDDING_KINDS: EventKind[] = ["mehndi", "baraat", "waleema", "nikah", "dholki", "engagement"];

export function isWedding(config: CardConfig): boolean {
  return config.events.some((e) => WEDDING_KINDS.includes(e.kind));
}

/* ---------- colour helpers ---------- */

/** Best-effort luminance of a CSS colour (hex / rgb[a]). Unknown formats return null. */
export function luminance(color: string): number | null {
  const c = color.trim().toLowerCase();
  let r: number;
  let g: number;
  let b: number;
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, (x) => x + x) : hex[1];
    r = parseInt(h.slice(0, 2), 16);
    g = parseInt(h.slice(2, 4), 16);
    b = parseInt(h.slice(4, 6), 16);
  } else {
    const rgb = c.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/);
    if (!rgb) return c === "white" ? 1 : c === "black" ? 0 : null;
    r = Number(rgb[1]);
    g = Number(rgb[2]);
    b = Number(rgb[3]);
  }
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** True when text in this colour is light, i.e. it sits on a dark scene. */
export function isLightInk(color: string): boolean {
  const l = luminance(color);
  return l != null && l > 0.6;
}

export const alpha = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
export const mix = (a: string, b: string, pctA: number) => `color-mix(in srgb, ${a} ${pctA}%, ${b})`;

/** Five petal colours + a shadow, read by `.nc-petals i:nth-child(...)`. */
export type PetalTone = { a: string; b: string; c: string; d: string; e: string; shadow: string };

export function flowerTone(flower: { primary: string; secondary: string; dark: string }): PetalTone {
  return {
    a: "#FFFFFF",
    b: flower.primary,
    c: "#FFFFFF",
    d: mix(flower.primary, "#FFFFFF", 50),
    e: flower.dark,
    shadow: alpha(flower.dark, 32),
  };
}

export function blushTone(colors: CardConfig["look"]["colors"]): PetalTone {
  return {
    a: mix(colors.blushSoft, "#FFFFFF", 12),
    b: colors.blushSoft,
    c: colors.blush,
    d: "#FFFFFF",
    e: colors.blushDeep,
    shadow: alpha(colors.blush, 30),
  };
}

export function eventTone(e: CardEvent): PetalTone {
  return flowerTone(e.look.flower);
}

export function toneVars(tone: PetalTone): Record<string, string> {
  return {
    "--nc-pa": tone.a,
    "--nc-pb": tone.b,
    "--nc-pc": tone.c,
    "--nc-pd": tone.d,
    "--nc-pe": tone.e,
    "--nc-ps": tone.shadow,
  };
}

/** Append the media cache-buster. */
export function mediaUrl(path: string | undefined, version: string): string | undefined {
  if (!path) return undefined;
  if (/^(blob|data):/.test(path)) return path; // visitor's own file, previewed in the editor
  return `${path}${path.includes("?") ? "&" : "?"}v=${encodeURIComponent(version)}`;
}

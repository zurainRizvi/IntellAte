import { parseColor, toHex } from "@/engine/noor/legibility";
import type { CardConfig, Text } from "@/engine/schema";

/**
 * Every text and every colour in a composed card, addressed by path
 * ("events.1.schedule.0.title", "look.rsvp.accent"). The editor's "every word"
 * and "every colour" panels list these, and recipes store overrides by path.
 */

const isText = (v: unknown): v is Text => typeof v === "object" && v !== null && "en" in v && typeof (v as Text).en === "string" && Object.keys(v).every((k) => k === "en" || k === "ur");

/** Text the visitor may not rewrite: checked religious wording, and values derived from dates. */
const LOCKED = [/^blessing\./, /^monthYear$/, /^events\.\d+\.day$/];

export type TextEntry = { path: string; label: string; group: string; value: Text };

const words = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase())
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());

function labelFor(path: string, cfg: CardConfig): { group: string; label: string } {
  const p = path.split(".");
  if (p[0] === "events") {
    const e = cfg.events[Number(p[1])];
    const group = `Event ${Number(p[1]) + 1}: ${e?.name.en ?? ""}`;
    if (p[2] === "schedule") return { group, label: `Schedule ${Number(p[3]) + 1} · ${words(p[4])}` };
    return { group, label: words(p.slice(2).join(" ")) };
  }
  const groups: Record<string, string> = { people: "Names", host: "Invitation", headline: "Invitation", wording: "Invitation", entrance: "Opening", farewell: "Farewell", share: "Sharing" };
  return { group: groups[p[0]] ?? "Other", label: words(p.slice(p[0] === "headline" ? 0 : 1).join(" ") || p[0]) };
}

export function textEntries(cfg: CardConfig): TextEntry[] {
  const out: TextEntry[] = [];
  const walk = (v: unknown, path: string) => {
    if (path.startsWith("look") || path.startsWith("media")) return;
    if (isText(v)) {
      if (!LOCKED.some((re) => re.test(path))) out.push({ path, ...labelFor(path, cfg), value: v });
      return;
    }
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, path ? `${path}.${i}` : String(i)));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
  };
  walk(cfg, "");
  return out;
}

export type ColourEntry = { path: string; label: string; group: string; value: string; hex: string | null };

const COLOUR_SKIP = /(shadow|radius|fonts|motif|scene|scrim$|video|poster|freezeLastFrame|trimStart|zoom)/;

export function colourEntries(cfg: CardConfig): ColourEntry[] {
  const out: ColourEntry[] = [];
  const walk = (v: unknown, path: string, group: string) => {
    if (typeof v === "string") {
      if (COLOUR_SKIP.test(path)) return;
      const c = parseColor(v);
      out.push({ path, group, label: words(path.split(".").slice(path.startsWith("events") ? 3 : 2).join(" ") || path), value: v, hex: c ? toHex(c) : null });
      return;
    }
    if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`, group);
  };
  const L = cfg.look;
  walk(L.colors, "look.colors", "Page");
  walk(L.rsvp, "look.rsvp", "RSVP");
  walk(L.farewell, "look.farewell", "Farewell");
  walk(L.blessingFlower, "look.blessingFlower", "Blessing flowers");
  walk({ countdownBg: L.countdownBg, scratchBg: L.scratchBg, scratchFoil: L.scratchFoil }, "look", "Countdown & scratch");
  cfg.events.forEach((e, i) => walk(e.look, `events.${i}.look`, `Event ${i + 1}: ${e.name.en}`));
  return out;
}

/** Background values may be gradients: a solid hex replaces the whole value. */
export const isOverridablePath = (path: string) => /^(look\.|events\.\d+\.look\.)/.test(path) && !COLOUR_SKIP.test(path);
export const isTextPath = (path: string) => /^[a-zA-Z0-9.]+$/.test(path) && !LOCKED.some((re) => re.test(path)) && !/^(look|media)\./.test(path);

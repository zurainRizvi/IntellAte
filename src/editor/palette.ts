import { look, palette } from "@/cards/kit";
import type { CardConfig, CardConfigInput, EventLook, MotifKind, SceneKind } from "@/engine/schema";
import { contrastRatio, minRatio, over, parseColor, renderedPairs, toHex, type Rgba } from "@/engine/noor/legibility";
import { hexToOklch, mixHex, oklchToHex } from "./color";

/**
 * Palette generation from one colour, and the legibility guard that every
 * editor draft passes through (the same pairs scripts/media/check-cards.ts tests).
 */

export type CustomPalette = { color: string; mode: "light" | "dark"; accent?: string };

/** A complete look block + one event look from a single chosen colour. */
export function paletteFromColour(
  { color, mode, accent }: CustomPalette,
  extra: { fonts: { display: string; body: string }; motif: MotifKind; scene: SceneKind; scrim?: number },
): { look: CardConfigInput["look"]; eventLook: EventLook } {
  const o = hexToOklch(color) ?? { l: 0.5, c: 0.1, h: 30 };
  const h = o.h;
  const c = Math.min(o.c, 0.2);
  const C = (l: number, chroma: number, hue = h) => oklchToHex({ l, c: chroma, h: hue });
  const h2 = (h + 35) % 360;
  // The accent (lines, initials, buttons): the second colour if one was chosen, else the main colour's own hue.
  const a = accent ? hexToOklch(accent) : null;
  const ah = a?.h ?? h;
  const ac = a ? Math.min(Math.max(a.c, 0.02), 0.16) : c;
  const A = (l: number, chroma: number) => oklchToHex({ l, c: chroma, h: ah });

  if (mode === "light") {
    const page = C(0.975, 0.012);
    const pageDeep = C(0.925, Math.max(0.025, c * 0.25));
    const ink = C(0.24, Math.min(0.04, c * 0.4));
    const inkSoft = C(0.36, Math.min(0.045, c * 0.45));
    const gold = a ? A(Math.min(0.5, a.l), Math.max(a.c < 0.03 ? 0.01 : 0.06, ac)) : C(Math.min(0.45, o.l), Math.max(0.06, c));
    const metal = a ? A(Math.max(0.68, Math.min(0.8, a.l)), Math.max(a.c < 0.03 ? 0.01 : 0.06, ac)) : C(Math.max(0.68, Math.min(0.8, o.l)), Math.max(0.06, c));
    const blush = C(0.42, Math.max(0.06, c * 0.8), h2);
    const deep = C(0.3, Math.max(0.05, c * 0.7));
    const lk = palette({
      page,
      pageDeep,
      ink,
      inkSoft,
      muted: C(0.46, Math.min(0.04, c * 0.35)),
      gold,
      metal,
      blush,
      blushSoft: C(0.94, 0.03, h2),
      blushDeep: C(0.32, Math.max(0.05, c * 0.7), h2),
      farewellAccent: gold,
      farewellDeep: deep,
      countdownBg: `radial-gradient(ellipse at 50% 0%, #FFFFFF 0%, ${page} 60%, ${pageDeep} 100%)`,
      scratchBg: `linear-gradient(180deg, ${page} 0%, ${pageDeep} 100%)`,
      fonts: extra.fonts,
      motif: extra.motif,
      blessingFlower: { primary: metal, secondary: "#FFFFFF", dark: deep },
      scene: extra.scene,
      scrim: extra.scrim ?? 0.55,
    });
    const stage = C(0.22, Math.max(0.04, c * 0.5));
    const eventLook = look({
      cream: page,
      tint: pageDeep,
      deep: C(0.86, Math.max(0.04, c * 0.4)),
      accent: gold,
      soft: C(0.965, 0.015),
      flower: { primary: metal, secondary: page, dark: deep },
      ink,
      inkSoft,
      over: "light",
      stage,
      cardAccent: C(0.85, Math.max(0.06, c * 0.7)),
      backdrop: `radial-gradient(ellipse at 50% 20%, ${C(0.6, c)} 0%, ${stage} 70%, ${C(0.14, c * 0.4)} 100%)`,
    });
    return { look: lk, eventLook };
  }

  const page = C(0.18, Math.min(0.05, c * 0.4));
  const pageDeep = C(0.13, Math.min(0.04, c * 0.35));
  const ink = C(0.96, 0.012);
  const inkSoft = C(0.87, 0.025);
  const gold = a ? A(Math.max(0.76, Math.min(0.86, a.l + 0.1)), Math.max(a.c < 0.03 ? 0.01 : 0.06, ac)) : C(0.82, Math.max(0.06, c * 0.8));
  const metal = a ? A(Math.max(0.7, Math.min(0.8, a.l)), Math.max(a.c < 0.03 ? 0.01 : 0.06, ac)) : C(0.76, Math.max(0.06, c * 0.8));
  const blush = C(0.8, Math.max(0.06, c * 0.7), h2);
  const lk = palette({
    page,
    pageDeep,
    ink,
    inkSoft,
    muted: C(0.76, 0.025),
    gold,
    metal,
    blush,
    blushSoft: C(0.28, Math.min(0.06, c * 0.5), h2),
    blushDeep: C(0.88, 0.05, h2),
    farewellAccent: gold,
    farewellDeep: C(0.9, 0.04),
    countdownBg: `radial-gradient(ellipse at 50% 0%, ${C(0.26, c * 0.5)} 0%, ${page} 55%, ${pageDeep} 100%)`,
    scratchBg: `radial-gradient(ellipse at 50% 30%, ${C(0.24, c * 0.45)} 0%, ${pageDeep} 100%)`,
    fonts: extra.fonts,
    motif: extra.motif,
    blessingFlower: { primary: metal, secondary: C(0.24, c * 0.4), dark: pageDeep },
    scene: extra.scene,
    scrim: extra.scrim ?? 0.55,
  });
  // Dark cards keep the schedule dark too, so one accent reads on every surface.
  const eventLook = look({
    cream: C(0.22, Math.min(0.05, c * 0.4)),
    tint: page,
    deep: pageDeep,
    accent: gold,
    soft: C(0.21, Math.min(0.045, c * 0.4)),
    flower: { primary: metal, secondary: C(0.3, c * 0.4), dark: pageDeep },
    ink,
    inkSoft,
    over: "light",
    stage: pageDeep,
    cardAccent: gold,
    backdrop: `radial-gradient(ellipse at 50% 20%, ${C(0.45, c)} 0%, ${page} 65%, ${pageDeep} 100%)`,
  });
  return { look: lk, eventLook };
}

/* ---------------------------------------------------------- legibility guard */

/** Every config path that holds a text colour, so a failing pair can be traced back and fixed. */
function textColourPaths(config: CardConfig): string[] {
  const p = ["look.colors.ink", "look.colors.inkSoft", "look.colors.muted", "look.colors.gold", "look.colors.blush", "look.farewell.accent", "look.rsvp.ink", "look.rsvp.inkSoft", "look.rsvp.muted", "look.rsvp.accent"];
  config.events.forEach((_, i) => {
    for (const k of ["cardInk", "cardInkSoft", "cardAccent", "scheduleInk", "scheduleInkSoft", "scheduleAccent", "accent", "buttonText"]) p.push(`events.${i}.look.${k}`);
  });
  return p;
}

const get = (o: unknown, path: string) => path.split(".").reduce<unknown>((c, k) => (c == null ? undefined : (c as Record<string, unknown>)[k]), o);
function set(o: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split(".");
  let cur: Record<string, unknown> = o;
  for (const k of keys.slice(0, -1)) cur = cur[k] as Record<string, unknown>;
  cur[keys[keys.length - 1]] = value;
}

const lum = (c: Rgba) => {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
};

export type LegibilityReport = { fixed: string[]; failing: string[]; worst: number };

/**
 * Nudges every failing text colour toward black (on light surfaces) or white
 * (on dark ones) until all pairs reach WCAG: 4.5:1 body, 3:1 display.
 * Returns a new config plus what changed and anything still failing.
 */
export function fixLegibility(input: CardConfig): { config: CardConfig; report: LegibilityReport } {
  const config = structuredClone(input) as CardConfig;
  const paths = textColourPaths(config);
  const fixed = new Set<string>();
  for (let round = 0; round < 14; round++) {
    const failing = renderedPairs(config).filter((p) => p.ratio < minRatio(p.role));
    if (!failing.length) break;
    // Text over footage: deepen the scrim rather than recolour the ink.
    if (failing.some((p) => p.section === "opening") && config.media.opening?.video && config.look.scrim < 0.85) {
      config.look.scrim = Math.min(0.85, +(config.look.scrim + 0.05).toFixed(2));
      fixed.add("look.scrim");
      continue;
    }
    for (const pair of failing) {
      const bg = parseColor(pair.tested);
      if (!bg) continue;
      const toward = lum(bg) > 0.18 ? "#000000" : "#FFFFFF";
      for (const path of paths) {
        if (get(config, path) !== pair.fg) continue;
        const fg = parseColor(pair.fg);
        if (!fg) continue;
        const solid = toHex(fg.a < 1 ? over(fg, bg) : fg);
        set(config as unknown as Record<string, unknown>, path, mixHex(solid, toward, 0.14));
        fixed.add(path.replace(/^events\.\d+\./, "events."));
      }
    }
  }
  const pairs = renderedPairs(config);
  const failing = pairs.filter((p) => p.ratio < minRatio(p.role)).map((p) => `${p.section} › ${p.label} (${p.ratio.toFixed(2)}:1)`);
  const worst = Math.min(...pairs.map((p) => p.ratio / minRatio(p.role)));
  return { config, report: { fixed: [...fixed], failing, worst } };
}

/** Contrast of text on a solid colour, for the colour-picker chip. */
export function ratioOn(fg: string, bg: string): number {
  const a = parseColor(fg);
  const b = parseColor(bg);
  return a && b ? contrastRatio(over(a, b), b) : 0;
}

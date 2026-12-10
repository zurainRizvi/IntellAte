import type { CardConfig, EventLook } from "@/engine/schema";

/*
 * Legibility tokens shared by the engine and scripts/media/check-cards.ts.
 *
 * Every surface that carries text is derived here, so the contrast checker
 * tests exactly the colour pairs the engine paints. Pure TS: no React, no DOM.
 */

export type Rgba = { r: number; g: number; b: number; a: number };

/* ---------- parsing ---------- */

const NAMED: Record<string, Rgba> = {
  white: { r: 255, g: 255, b: 255, a: 1 },
  black: { r: 0, g: 0, b: 0, a: 1 },
  transparent: { r: 0, g: 0, b: 0, a: 0 },
};

/** Split on commas that are not inside parentheses. */
export function splitTopLevel(input: string, sep = ","): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of input) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === sep && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function inner(fn: string): string | null {
  const open = fn.indexOf("(");
  const close = fn.lastIndexOf(")");
  if (open < 0 || close < open) return null;
  return fn.slice(open + 1, close);
}

/** Parse one CSS colour (hex, rgb[a], named, color-mix in srgb). Null when unknown. */
export function parseColor(value: string): Rgba | null {
  const c = value.trim().toLowerCase();
  if (NAMED[c]) return { ...NAMED[c] };
  const hex = c.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = h.replace(/./g, (x) => x + x);
    if (h.length !== 6 && h.length !== 8) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  if (c.startsWith("rgb")) {
    const body = inner(c);
    if (!body) return null;
    const parts = body.split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const num = (p: string, scale: number) => (p.endsWith("%") ? (Number.parseFloat(p) / 100) * scale : Number.parseFloat(p));
    return { r: num(parts[0], 255), g: num(parts[1], 255), b: num(parts[2], 255), a: parts[3] != null ? num(parts[3], 1) : 1 };
  }
  if (c.startsWith("color-mix(")) {
    const body = inner(c);
    if (!body) return null;
    const args = splitTopLevel(body);
    if (args.length !== 3 || !args[0].includes("srgb")) return null;
    const term = (s: string): { color: Rgba | null; pct: number | null } => {
      const m = s.match(/^(.*?)(?:\s+([\d.]+)%)?$/);
      if (!m) return { color: null, pct: null };
      return { color: parseColor(m[1]), pct: m[2] != null ? Number(m[2]) / 100 : null };
    };
    const a = term(args[1]);
    const b = term(args[2]);
    if (!a.color || !b.color) return null;
    let pa = a.pct;
    let pb = b.pct;
    if (pa == null && pb == null) pa = pb = 0.5;
    else if (pa == null) pa = 1 - (pb as number);
    else if (pb == null) pb = 1 - pa;
    const total = (pa as number) + (pb as number);
    const wa = (pa as number) / total;
    const wb = (pb as number) / total;
    // CSS color-mix interpolates premultiplied colours.
    const alphaOut = a.color.a * wa + b.color.a * wb;
    const ch = (k: "r" | "g" | "b") => (alphaOut === 0 ? 0 : (a.color![k] * a.color!.a * wa + b.color![k] * b.color!.a * wb) / alphaOut);
    const scale = Math.min(1, total);
    return { r: ch("r"), g: ch("g"), b: ch("b"), a: alphaOut * scale };
  }
  return null;
}

/** Alpha-composite `top` over an opaque `base`. */
export function over(top: Rgba, base: Rgba): Rgba {
  const a = top.a;
  return { r: top.r * a + base.r * (1 - a), g: top.g * a + base.g * (1 - a), b: top.b * a + base.b * (1 - a), a: 1 };
}

export function toHex(c: Rgba): string {
  const h = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`.toUpperCase();
}

/** WCAG relative luminance (0..1). */
export function relLuminance(c: Rgba): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

export function contrastRatio(a: Rgba, b: Rgba): number {
  const la = relLuminance(a);
  const lb = relLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Every solid colour a CSS background can show, composited over `base`.
 * Gradients contribute each colour stop; url() images and var() are skipped
 * (the caller is told via `notes`). Layers stack top-first, as in CSS.
 */
export function backgroundSamples(css: string, base: Rgba): { colors: Rgba[]; notes: string[] } {
  const notes: string[] = [];
  const layers = splitTopLevel(css);
  // Bottom layer first so solid layers become the base for those above.
  let floor = base;
  let samples: Rgba[] = [];
  for (const layer of [...layers].reverse()) {
    const l = layer.trim();
    if (/^url\(/i.test(l) || /\burl\(/i.test(l)) {
      notes.push("image layer ignored");
      continue;
    }
    if (/gradient\(/i.test(l)) {
      const body = inner(l);
      if (!body) continue;
      const stops: Rgba[] = [];
      for (const arg of splitTopLevel(body)) {
        // A stop is "<color> [pos]"; the colour may itself contain spaces inside parens.
        const m = arg.match(/^((?:[a-z-]+\([^)]*(?:\([^)]*\)[^)]*)*\))|#[0-9a-f]+|[a-z]+)/i);
        const col = m ? parseColor(m[1]) : null;
        if (col) stops.push(over(col, floor));
      }
      if (stops.length) {
        samples = stops;
        notes.push(`gradient (${stops.length} stops)`);
      }
      continue;
    }
    const solid = parseColor(l);
    if (solid) {
      floor = over(solid, floor);
      samples = [floor];
    } else notes.push(`unparsed layer "${l.slice(0, 32)}"`);
  }
  return { colors: samples.length ? samples : [floor], notes };
}

/** The colour of a background with the worst contrast against `fg`. */
export function worstBackground(fg: Rgba, css: string, base: Rgba): { bg: Rgba; note: string } {
  const { colors, notes } = backgroundSamples(css, base);
  let worst = colors[0];
  for (const c of colors) if (contrastRatio(over(fg, c), c) < contrastRatio(over(fg, worst), worst)) worst = c;
  return { bg: worst, note: notes.join("; ") };
}

/* ---------- derived surfaces (the engine paints exactly these) ---------- */

const must = (value: string, fallback: Rgba = NAMED.white): Rgba => parseColor(value) ?? fallback;

export function isDark(color: string): boolean {
  const c = parseColor(color);
  return c ? relLuminance(c) < 0.18 : false;
}

/** Solid surface around an event's media window and info panel. */
export function eventStage(look: EventLook): string {
  if (look.stage) return look.stage;
  return isDark(look.cardInk) ? look.soft : look.flower.dark;
}

/** Dark tint used under any text that overlaps footage or a code scene. */
export function scrimTint(config: CardConfig): string {
  const { ink, pageDeep } = config.look.colors;
  const i = parseColor(ink);
  const d = parseColor(pageDeep);
  if (!i || !d) return "#0B0806";
  return relLuminance(i) < relLuminance(d) ? ink : pageDeep;
}

/** Light ink used on scrimmed footage (opening invite line). */
export function overlayInk(config: CardConfig): string {
  const { ink, page } = config.look.colors;
  const i = parseColor(ink);
  const p = parseColor(page);
  if (!i || !p) return "#FFF8EE";
  return relLuminance(i) > relLuminance(p) ? ink : page;
}

/** Combined opacity behind the invite line over video: full-bleed scrim `s` plus a local plate at 0.6·s. */
export function overlayAlpha(scrim: number): number {
  return 1 - (1 - scrim) * (1 - scrim * 0.6);
}

/** The scratch tablet surface: the card colour washed with blushSoft (works for light and dark cards). */
export function scratchTablet(colors: CardConfig["look"]["colors"]): string {
  const m = (pct: number) => `color-mix(in srgb, ${colors.blushSoft} ${pct}%, ${colors.cardSolid})`;
  return `linear-gradient(165deg, ${colors.cardSolid} 0%, ${m(12)} 48%, ${m(30)} 100%)`;
}

/** Opacity of cardSolid under creamGlass in the hero panel. */
export const HERO_BASE_ALPHA = 0.72;

/**
 * Ink for text on an accent-filled button: whichever config ink reads best
 * against every colour the fill shows (e.g. both ends of a gradient).
 */
export function inkOn(fills: string[], candidates: string[], base = "#FFFFFF"): string {
  const bgs = fills.map((f) => over(must(f), must(base)));
  let best = candidates[0];
  let bestRatio = -1;
  for (const c of candidates) {
    const col = parseColor(c);
    if (!col) continue;
    const r = Math.min(...bgs.map((b) => contrastRatio(over(col, b), b)));
    if (r > bestRatio) {
      bestRatio = r;
      best = c;
    }
  }
  return best;
}

/* ---------- the pairs the engine renders ---------- */

export type TextRole = "body" | "display";

export type ContrastPair = {
  section: string;
  label: string;
  fg: string;
  /** CSS background as configured. */
  bg: string;
  role: TextRole;
  ratio: number;
  /** Solid colour actually tested. */
  tested: string;
  note: string;
};

const MIN: Record<TextRole, number> = { body: 4.5, display: 3 };
export const minRatio = (role: TextRole) => MIN[role];

/**
 * All text/background pairs the Noor engine paints for this config.
 * `base` is what sits beneath a translucent surface (page colour, stage, etc).
 */
export function renderedPairs(config: CardConfig): ContrastPair[] {
  const { colors, rsvp, farewell } = config.look;
  const pairs: ContrastPair[] = [];
  const page = must(colors.page);
  const solid = over(must(colors.cardSolid), page);

  const add = (section: string, label: string, fg: string, bgCss: string, base: Rgba, role: TextRole, extraNote = "") => {
    const fgc = must(fg);
    const { bg, note } = worstBackground(fgc, bgCss, base);
    const ratio = contrastRatio(over(fgc, bg), bg);
    pairs.push({ section, label, fg, bg: bgCss, role, ratio, tested: toHex(bg), note: [note, extraNote].filter(Boolean).join("; ") });
  };

  // Hero panel: creamGlass over cardSolid@72% over whatever is behind (tested on pageDeep).
  const behind = must(colors.pageDeep);
  const heroBase = over({ ...must(colors.cardSolid), a: HERO_BASE_ALPHA }, behind);
  add("hero", "names (display)", colors.ink, colors.creamGlass, heroBase, "display", "panel over pageDeep");
  add("hero", "ampersand (display)", colors.gold, colors.creamGlass, heroBase, "display", "panel over pageDeep");
  add("hero", "families eyebrow", colors.gold, colors.creamGlass, heroBase, "body");
  add("hero", "headline", colors.inkSoft, colors.creamGlass, heroBase, "body");

  // Opening invite line.
  if (config.media.opening?.video) {
    const tint = must(scrimTint(config));
    const plate = over({ ...tint, a: overlayAlpha(config.look.scrim) }, NAMED.white);
    add("opening", "invite over video", overlayInk(config), toHex(plate), plate, "body", `scrim ${config.look.scrim} tint over white footage (worst case)`);
  } else {
    add("opening", "invite panel", colors.ink, colors.cardSolid, page, "body");
  }

  if (config.blessing && config.sections.blessing) {
    add("blessing", "arabic / title", colors.ink, colors.card, page, "display");
    add("blessing", "eyebrow", colors.gold, colors.card, page, "body");
    add("blessing", "dua / meaning", colors.inkSoft, colors.card, page, "body");
    add("blessing", "reference", colors.muted, colors.card, page, "body");
  }

  if (config.sections.scratch) {
    add("scratch", "title", colors.ink, colors.cardSolid, page, "display");
    add("scratch", "eyebrow / subtitle", colors.blush, colors.cardSolid, page, "body");
    const tablet = scratchTablet(colors);
    add("scratch", "tablet names/dates", colors.ink, tablet, solid, "body");
    add("scratch", "tablet month/year", colors.blush, tablet, solid, "body");
    add("scratch", "tablet city", colors.muted, tablet, solid, "body");
    config.events.forEach((e) => add("scratch", `tablet day (${e.id})`, e.look.accent, tablet, solid, "body"));
    add("scratch", "reveal button", colors.ink, `color-mix(in srgb, ${colors.blushSoft} 15%, ${colors.cardSolid})`, solid, "body");
  }

  if (config.sections.countdown) {
    add("countdown", "title", colors.ink, colors.cardSolid, page, "display");
    add("countdown", "numbers (display)", colors.blush, colors.cardSolid, page, "display");
    add("countdown", "eyebrow", colors.blush, colors.cardSolid, page, "body");
    add("countdown", "unit labels", colors.muted, colors.cardSolid, page, "body");
  }

  config.events.forEach((e) => {
    const l = e.look;
    const stage = must(eventStage(l));
    const panel = over(must(l.panelBg, { r: 0, g: 0, b: 0, a: 0 }), stage);
    const sec = `event:${e.id}`;
    add(sec, "name / venue", l.cardInk, toHex(panel), panel, "body");
    add(sec, "soft text (address)", l.cardInkSoft, toHex(panel), panel, "body");
    add(sec, "accent (eyebrow/time)", l.cardAccent, toHex(panel), panel, "body");
    add(sec, "buttons", l.buttonText, l.buttonBg, panel, "body");
    if (config.sections.schedule && e.schedule.length) {
      const sch = `schedule:${e.id}`;
      // Timeline sits on a solid `soft` panel over the schedule background.
      const soft = over(must(l.soft), page);
      add(sch, "titles", l.scheduleInk, l.soft, soft, "body");
      add(sch, "descriptions", l.scheduleInkSoft, l.soft, soft, "body");
      add(sch, "times / accent", l.scheduleAccent, l.soft, soft, "body");
    }
  });

  if (config.sections.farewell) {
    add("farewell", "title / body", colors.ink, colors.cardSolid, page, "body");
    add("farewell", "accent title (display)", farewell.accent, colors.cardSolid, page, "display");
    add("farewell", "eyebrow", farewell.accent, colors.cardSolid, page, "body");
    add("farewell", "body soft", colors.inkSoft, colors.cardSolid, page, "body");
  }

  if (config.sections.rsvp) {
    const base = solid;
    add("rsvp", "ink", rsvp.ink, rsvp.bg, base, "body", "panel over cardSolid");
    add("rsvp", "inkSoft", rsvp.inkSoft, rsvp.bg, base, "body");
    add("rsvp", "muted", rsvp.muted, rsvp.bg, base, "body");
    add("rsvp", "labels (accent)", rsvp.accent, rsvp.bg, base, "body");
    const panelWorst = worstBackground(must(rsvp.ink), rsvp.bg, base).bg;
    add("rsvp", "field text", rsvp.ink, rsvp.field, panelWorst, "body");
    const btnInk = inkOn([rsvp.accentSoft, rsvp.accent], [rsvp.ink, colors.cardSolid, colors.ink]);
    add("rsvp", "submit button", btnInk, `linear-gradient(135deg, ${rsvp.accentSoft}, ${rsvp.accent})`, base, "body");
  }

  add("controls", "music / language", colors.ink, colors.cardSolid, page, "body");
  return pairs;
}

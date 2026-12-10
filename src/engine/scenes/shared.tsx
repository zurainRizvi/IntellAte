"use client";

import type { CSSProperties, ReactNode } from "react";
import type { CardConfig } from "@/engine/schema";
import type { SceneProps } from "./types";
import "./scenes.css";

/* ------------------------------------------------------------------ colour */

type RGB = [number, number, number];

/** Parses #rgb / #rrggbb. Returns null for anything else (color-mix, rgba…). */
export function parseHex(input: string): RGB | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const hex2 = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
const toHex = ([r, g, b]: RGB) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

/** Mixes two hex colours in sRGB (t=0 → a, t=1 → b). Falls back to `a`. */
export function mix(a: string, b: string, t: number): string {
  const A = parseHex(a);
  const B = parseHex(b);
  if (!A || !B) return a;
  return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}

/** Hex colour with alpha, as rgba(). */
export function alpha(color: string, a: number): string {
  const c = parseHex(color);
  if (!c) return color;
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
}

/** Relative luminance 0…1 (for choosing light/dark tints). */
export function luminance(color: string): number {
  const c = parseHex(color);
  if (!c) return 0.5;
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
}

/**
 * The palette roles every scene draws from. All come from config.look.colors,
 * so changing a card's palette re-colours its scene.
 *  - page / pageDeep: ground (paper, sky or night)
 *  - ink: darkest tone
 *  - gold / goldSoft: the hero metal or line colour (gold ink, rose gold, silver, brass, safety orange…)
 *  - blush / blushSoft / blushDeep: the secondary accent family (fuchsia, dawn blue, teal, blueprint…)
 */
export type SceneColors = {
  page: string;
  pageDeep: string;
  ink: string;
  inkSoft: string;
  gold: string;
  goldSoft: string;
  blush: string;
  blushSoft: string;
  blushDeep: string;
  white: string;
};

export function sceneColors(config: CardConfig): SceneColors {
  const c = config.look.colors;
  return {
    page: c.page,
    pageDeep: c.pageDeep,
    ink: c.ink,
    inkSoft: c.inkSoft,
    gold: c.gold,
    goldSoft: c.goldSoft,
    blush: c.blush,
    blushSoft: c.blushSoft,
    blushDeep: c.blushDeep,
    white: c.white || "#FFFFFF",
  };
}

/* ------------------------------------------------------------------ maths */

/** Deterministic PRNG so decorative scatter is stable between renders. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Pt = [number, number];

const f1 = (n: number) => Math.round(n * 10) / 10;

/** Smooth closed or open path through points (Catmull-Rom → cubic Bézier). */
export function smoothPath(pts: Pt[], closed = false, tension = 1): string {
  if (pts.length < 2) return "";
  const n = pts.length;
  const get = (i: number): Pt => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return closed ? d + " Z" : d;
}

/** Polygon "x,y x,y" string. */
export const poly = (pts: Pt[]) => pts.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

/**
 * A hand-drawn ellipse: points around an ellipse with low-frequency wobble.
 * `overshoot` (radians) lets the stroke run a little past its start like a pencil.
 */
export function wobblyEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  seed: number,
  wobble = 1.2,
  overshoot = 0.35,
): string {
  const rnd = seeded(seed);
  const ph1 = rnd() * Math.PI * 2;
  const ph2 = rnd() * Math.PI * 2;
  const start = rnd() * Math.PI * 2;
  const steps = 28;
  const total = Math.PI * 2 + overshoot;
  const pts: Pt[] = [];
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  for (let i = 0; i <= steps; i++) {
    const a = start + (total * i) / steps;
    const w = 1 + (wobble / Math.max(rx, ry)) * (Math.sin(a * 2 + ph1) * 0.7 + Math.sin(a * 3 + ph2) * 0.5);
    // drift outward slightly on the overshoot so the end doesn't sit on the start
    const drift = 1 + Math.max(0, a - start - Math.PI * 2) * 0.02;
    const x = Math.cos(a) * rx * w * drift;
    const y = Math.sin(a) * ry * w * drift;
    pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
  }
  return smoothPath(pts);
}

/* --------------------------------------------------------------- styling */

/** Style object that accepts CSS custom properties. */
export const vars = (o: Record<string, string | number | undefined>): CSSProperties => o as CSSProperties;

/** Timing for a `.scn-draw` / `.scn-fade` element: delay and duration in seconds. */
export const at = (d: number, t = 1.2, extra?: Record<string, string | number>): CSSProperties =>
  vars({ "--d": `${d}s`, "--t": `${t}s`, ...extra });

/* ------------------------------------------------------------------ root */

export function SceneRoot({
  kind,
  playing,
  reducedMotion,
  slot,
  background,
  children,
  style,
}: {
  kind: string;
  playing: boolean;
  reducedMotion: boolean;
  slot: SceneProps["slot"];
  background?: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const cls = ["scn-root", `scn-${kind}`, `scn-slot-${slot}`];
  if (!playing && !reducedMotion) cls.push("scn-paused");
  if (reducedMotion) cls.push("scn-still");
  return (
    <div className={cls.join(" ")} aria-hidden="true" style={{ background, ...style }}>
      {children}
    </div>
  );
}

/** Viewbox per slot: tall phone for opening/hero, ~16:10 for events. */
export function frame(slot: SceneProps["slot"]) {
  return slot === "event" ? { w: 400, h: 250 } : { w: 390, h: 844 };
}

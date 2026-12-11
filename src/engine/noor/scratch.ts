import type { CardConfig, ScratchMethod, ScratchShape, ScratchTexture } from "@/engine/schema";
import { parseColor, type Rgba } from "./legibility";

/*
 * Save-the-date reveal: shapes (SVG paths in a 0–1 box, used for the CSS clip,
 * the outline and canvas hit-testing) and the cover textures painted on canvas.
 * Browser-only helpers (canvas); no React.
 */

/* ---------- shapes ---------- */

/** Closed path from a polar radius function r(θ) around (0.5, 0.5), θ from the top, clockwise. */
function polar(r: (theta: number) => number, steps = 240): string {
  const pts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const th = (i / steps) * Math.PI * 2;
    const rr = r(th);
    const x = 0.5 + rr * Math.sin(th);
    const y = 0.5 - rr * Math.cos(th);
    pts.push(`${x.toFixed(4)},${y.toFixed(4)}`);
  }
  return `M${pts[0]} L${pts.slice(1).join(" L")} Z`;
}

function polygon(points: [number, number][]): string {
  return `M${points.map(([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`).join(" L")} Z`;
}

const starTile = (() => {
  // Eight-point khatam: alternate outer points and shallow inner corners.
  const pts: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const th = (i / 16) * Math.PI * 2;
    const rr = i % 2 === 0 ? 0.5 : 0.405;
    pts.push([0.5 + rr * Math.sin(th), 0.5 - rr * Math.cos(th)]);
  }
  return polygon(pts);
})();

export type ShapeSpec = {
  /** Clip / outline path in objectBoundingBox units. */
  path: string;
  /** Box size for one event and for a list of events. */
  size: { single: [string, string]; list: [string, string] };
  /** Padding of the revealed content (single, list). */
  pad: { single: string; list: string };
  /** Vertical centre of the cover label, 0–1. */
  labelY: number;
  /** Max label width as a fraction of the box. */
  labelW: number;
  /** Extra outline art drawn on top (always visible), same units. */
  extra?: string;
  /** Dashed outline art (ticket perforation). */
  dashed?: string;
  /** Square-ish shapes get radial textures (brushed metal, wax). */
  round?: boolean;
  /** Direction from the centre to the point the peel starts from (LTR; mirrored for RTL). */
  peelFrom?: [number, number];
};

const SQUARE_SINGLE: [string, string] = ["min(252px, 70vw)", "min(252px, 70vw)"];
const SQUARE_LIST: [string, string] = ["min(284px, 80vw)", "min(284px, 80vw)"];

export const SHAPES: Record<ScratchShape, ShapeSpec> = {
  tablet: {
    path: "M0.08,0.26 C0.08,0.08 0.26,0.015 0.5,0.015 C0.74,0.015 0.92,0.08 0.92,0.26 L0.92,0.9 Q0.92,0.975 0.8,0.975 L0.2,0.975 Q0.08,0.975 0.08,0.9 Z",
    size: { single: ["min(236px, 70vw)", "min(230px, 40vh)"], list: ["min(268px, 78vw)", "min(280px, 46vh)"] },
    pad: { single: "40px 24px 24px", list: "52px 28px 34px" },
    labelY: 0.52,
    labelW: 0.78,
  },
  arch: {
    path: "M0.06,0.985 L0.06,0.4 C0.06,0.25 0.22,0.17 0.34,0.12 C0.42,0.09 0.47,0.05 0.5,0.012 C0.53,0.05 0.58,0.09 0.66,0.12 C0.78,0.17 0.94,0.25 0.94,0.4 L0.94,0.985 Z",
    size: { single: ["min(232px, 68vw)", "min(270px, 44vh)"], list: ["min(262px, 76vw)", "min(316px, 50vh)"] },
    pad: { single: "64px 26px 22px", list: "78px 30px 26px" },
    labelY: 0.6,
    labelW: 0.8,
    extra: "M0.12,0.985 L0.12,0.41 C0.12,0.29 0.25,0.22 0.36,0.175 C0.43,0.15 0.475,0.115 0.5,0.08 C0.525,0.115 0.57,0.15 0.64,0.175 C0.75,0.22 0.88,0.29 0.88,0.41 L0.88,0.985",
  },
  circle: {
    path: polar(() => 0.5),
    size: { single: SQUARE_SINGLE, list: SQUARE_LIST },
    pad: { single: "40px 34px 36px", list: "46px 40px 42px" },
    labelY: 0.5,
    labelW: 0.72,
    extra: polar(() => 0.455),
    round: true,
  },
  coin: {
    path: polar((th) => (Math.cos(th * 60) > 0 ? 0.5 : 0.488), 720),
    size: { single: SQUARE_SINGLE, list: SQUARE_LIST },
    pad: { single: "40px 34px 36px", list: "46px 40px 42px" },
    labelY: 0.5,
    labelW: 0.7,
    extra: polar(() => 0.445),
    round: true,
  },
  seal: {
    path: polar((th) => 0.468 + 0.018 * Math.sin(th * 7 + 0.6) + 0.012 * Math.sin(th * 13 + 2.1) + 0.006 * Math.sin(th * 23)),
    size: { single: SQUARE_SINGLE, list: SQUARE_LIST },
    pad: { single: "42px 36px 38px", list: "48px 42px 44px" },
    labelY: 0.66,
    labelW: 0.66,
    extra: polar(() => 0.41),
    round: true,
  },
  scallop: {
    path: polar((th) => 0.455 + 0.045 * Math.abs(Math.cos(th * 8))),
    size: { single: SQUARE_SINGLE, list: SQUARE_LIST },
    pad: { single: "42px 36px 38px", list: "48px 40px 44px" },
    labelY: 0.5,
    labelW: 0.7,
    extra: polar(() => 0.42),
    round: true,
  },
  hexagon: {
    path: polygon([
      [0.5, 0.01],
      [0.985, 0.255],
      [0.985, 0.745],
      [0.5, 0.99],
      [0.015, 0.745],
      [0.015, 0.255],
    ]),
    size: { single: ["min(240px, 68vw)", "min(262px, 74vw)"], list: ["min(270px, 78vw)", "min(296px, 84vw)"] },
    pad: { single: "48px 26px 46px", list: "54px 30px 52px" },
    labelY: 0.5,
    labelW: 0.78,
    extra: polygon([
      [0.5, 0.06],
      [0.94, 0.28],
      [0.94, 0.72],
      [0.5, 0.94],
      [0.06, 0.72],
      [0.06, 0.28],
    ]),
  },
  tile: {
    path: starTile,
    size: { single: ["min(262px, 74vw)", "min(262px, 74vw)"], list: ["min(292px, 82vw)", "min(292px, 82vw)"] },
    pad: { single: "44px 40px 40px", list: "50px 44px 46px" },
    labelY: 0.5,
    labelW: 0.66,
    round: true,
  },
  heart: {
    path: "M0.5,0.975 C0.33,0.86 0.02,0.66 0.02,0.34 C0.02,0.15 0.15,0.03 0.29,0.03 C0.39,0.03 0.46,0.09 0.5,0.18 C0.54,0.09 0.61,0.03 0.71,0.03 C0.85,0.03 0.98,0.15 0.98,0.34 C0.98,0.66 0.67,0.86 0.5,0.975 Z",
    size: { single: ["min(262px, 74vw)", "min(250px, 70vw)"], list: ["min(296px, 84vw)", "min(286px, 80vw)"] },
    pad: { single: "34px 40px 64px", list: "36px 44px 70px" },
    labelY: 0.42,
    labelW: 0.66,
    peelFrom: [0, 1],
  },
  ticket: {
    path: "M0.05,0 L0.95,0 A0.05,0.07 0 0,0 1,0.07 L1,0.74 A0.05,0.07 0 0,0 1,0.88 L1,0.93 A0.05,0.07 0 0,0 0.95,1 L0.05,1 A0.05,0.07 0 0,0 0,0.93 L0,0.88 A0.05,0.07 0 0,0 0,0.74 L0,0.07 A0.05,0.07 0 0,0 0.05,0 Z",
    size: { single: ["min(292px, 82vw)", "min(236px, 40vh)"], list: ["min(300px, 84vw)", "min(286px, 46vh)"] },
    pad: { single: "22px 30px 10px", list: "24px 30px 10px" },
    labelY: 0.4,
    labelW: 0.8,
    dashed: "M0.06,0.81 L0.94,0.81",
  },
  envelope: {
    path: "M0.03,0.02 L0.97,0.02 Q0.99,0.02 0.99,0.05 L0.99,0.95 Q0.99,0.98 0.97,0.98 L0.03,0.98 Q0.01,0.98 0.01,0.95 L0.01,0.05 Q0.01,0.02 0.03,0.02 Z",
    size: { single: ["min(292px, 82vw)", "min(226px, 38vh)"], list: ["min(300px, 84vw)", "min(276px, 44vh)"] },
    pad: { single: "26px 28px 20px", list: "26px 28px 22px" },
    labelY: 0.78,
    labelW: 0.8,
  },
  card: {
    path: "M0.06,0.02 L0.94,0.02 Q0.99,0.02 0.99,0.09 L0.99,0.91 Q0.99,0.98 0.94,0.98 L0.06,0.98 Q0.01,0.98 0.01,0.91 L0.01,0.09 Q0.01,0.02 0.06,0.02 Z",
    size: { single: ["min(296px, 84vw)", "min(206px, 36vh)"], list: ["min(300px, 84vw)", "min(260px, 44vh)"] },
    pad: { single: "18px 24px 16px", list: "20px 24px 18px" },
    labelY: 0.42,
    labelW: 0.82,
  },
  cloud: {
    path: "M0.15,0.97 L0.85,0.97 C0.95,0.97 1,0.88 1,0.78 C1,0.66 0.93,0.57 0.83,0.57 C0.87,0.4 0.77,0.25 0.63,0.27 C0.59,0.12 0.46,0.03 0.33,0.08 C0.2,0.12 0.14,0.25 0.17,0.38 C0.07,0.4 0,0.5 0,0.62 C0,0.7 0.02,0.76 0.06,0.8 C0.01,0.88 0.06,0.97 0.15,0.97 Z",
    size: { single: ["min(292px, 82vw)", "min(262px, 74vw)"], list: ["min(300px, 84vw)", "min(290px, 80vw)"] },
    pad: { single: "78px 30px 18px", list: "84px 32px 20px" },
    labelY: 0.66,
    labelW: 0.76,
  },
};

export const DEFAULT_TEXTURE: Record<ScratchMethod, ScratchTexture> = {
  scratch: "foil",
  rub: "petals",
  frost: "frost",
  peel: "foil",
  crack: "wax",
  slide: "foil",
};

/** Shapes whose slide cover moves out as one piece (a card from a sleeve) instead of parting doors. */
export const SLEEVE_SHAPES: ScratchShape[] = ["card", "envelope", "ticket"];

/** Textures that look metallic enough for the moving shimmer. */
export const SHIMMER_TEXTURES: ScratchTexture[] = ["foil", "brushed", "glitter", "deco", "ink", "wax"];

/* ---------- colour helpers ---------- */

const GREY: Rgba = { r: 128, g: 128, b: 128, a: 1 };
export const rgb = (c: string): Rgba => parseColor(c) ?? GREY;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** `t` of `a`, the rest `b` (like color-mix(a t, b)). */
export const blend = (a: Rgba, b: Rgba, t: number): Rgba => ({
  r: lerp(b.r, a.r, t),
  g: lerp(b.g, a.g, t),
  b: lerp(b.b, a.b, t),
  a: 1,
});
export const css = (c: Rgba, alphaOverride?: number) =>
  `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${alphaOverride ?? c.a})`;
const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
const lum = (c: Rgba) => {
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
};
const contrast = (a: Rgba, b: Rgba) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** Whichever candidate reads best on `bg`. */
export function bestInk(bg: Rgba, candidates: Rgba[]): Rgba {
  let best = candidates[0];
  let ratio = -1;
  for (const c of candidates) {
    const r = contrast(c, bg);
    if (r > ratio) {
      ratio = r;
      best = c;
    }
  }
  return best;
}

/** Small deterministic PRNG so a cover repaints identically. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- painting ---------- */

export type CoverPalette = {
  foil: Rgba;
  ink: Rgba;
  card: Rgba;
  page: Rgba;
  pageDeep: Rgba;
  blush: Rgba;
  blushSoft: Rgba;
  blushDeep: Rgba;
  gold: Rgba;
  goldSoft: Rgba;
};

export function coverPalette(look: CardConfig["look"]): CoverPalette {
  const c = look.colors;
  return {
    foil: rgb(look.scratch.foil ?? look.scratchFoil),
    ink: rgb(c.ink),
    card: rgb(c.cardSolid),
    page: rgb(c.page),
    pageDeep: rgb(c.pageDeep),
    blush: rgb(c.blush),
    blushSoft: rgb(c.blushSoft),
    blushDeep: rgb(c.blushDeep),
    gold: rgb(c.gold),
    goldSoft: rgb(c.goldSoft),
  };
}

export type PaintOptions = {
  texture: ScratchTexture;
  shape: ScratchShape;
  palette: CoverPalette;
  label: string;
  hint: string;
  /** Skip the painted label (the slide track carries it). */
  noLabel?: boolean;
  isRtl: boolean;
};

const darkest = (p: CoverPalette) => (lum(p.ink) < lum(p.card) ? p.ink : p.card);

/** Paints the cover into a context already scaled to CSS pixels (w × h). */
export function paintCover(ctx: CanvasRenderingContext2D, w: number, h: number, o: PaintOptions) {
  const p = o.palette;
  const spec = SHAPES[o.shape];
  const rand = rng(w * 7 + h * 13 + o.texture.length * 101);
  const m = Math.min(w, h);
  const cx = w / 2;
  const cy = h / 2;
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, w, h);

  /** Base colour the label is judged against. */
  let base = p.foil;
  let plate = false;

  switch (o.texture) {
    case "foil": {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, css(blend(p.foil, WHITE, 0.55)));
      g.addColorStop(0.3, css(blend(p.foil, WHITE, 0.8)));
      g.addColorStop(0.55, css(p.foil));
      g.addColorStop(0.78, css(blend(p.foil, WHITE, 0.62)));
      g.addColorStop(1, css(blend(p.foil, BLACK, 0.74)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 0.6;
      for (let i = 0; i < 140; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const len = 20 + rand() * 60;
        ctx.strokeStyle = rand() > 0.5 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.06)";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y - len * 0.42);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 0.6 + rand() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      base = blend(p.foil, WHITE, 0.75);
      break;
    }
    case "glitter": {
      const deep = lum(p.card) < 0.2 ? blend(p.foil, p.card, 0.12) : blend(p.foil, darkest(p), 0.18);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, css(blend(deep, BLACK, 0.85)));
      g.addColorStop(0.6, css(deep));
      g.addColorStop(1, css(blend(deep, p.foil, 0.75)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // milky band
      const band = ctx.createLinearGradient(0, h, w, 0);
      band.addColorStop(0.3, "rgba(255,255,255,0)");
      band.addColorStop(0.5, css(p.foil, 0.16));
      band.addColorStop(0.7, "rgba(255,255,255,0)");
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < Math.round((w * h) / 90); i++) {
        ctx.fillStyle = css(rand() > 0.3 ? WHITE : p.foil, 0.25 + rand() * 0.7);
        ctx.fillRect(rand() * w, rand() * h, 0.6 + rand() * 0.9, 0.6 + rand() * 0.9);
      }
      for (let i = 0; i < 16; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 3 + rand() * 6;
        ctx.fillStyle = css(WHITE, 0.85);
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r, y);
        ctx.quadraticCurveTo(x, y, x, y - r);
        ctx.fill();
      }
      base = deep;
      plate = true;
      break;
    }
    case "wax": {
      const g = ctx.createRadialGradient(w * 0.38, h * 0.32, m * 0.05, cx, cy, m * 0.62);
      g.addColorStop(0, css(blend(p.foil, WHITE, 0.72)));
      g.addColorStop(0.55, css(p.foil));
      g.addColorStop(1, css(blend(p.foil, BLACK, 0.55)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      paintSealEmblem(ctx, cx, spec.round ? cy - m * 0.06 : cy, m * 0.36, p.foil, !!spec.round);
      base = p.foil;
      plate = true;
      break;
    }
    case "petals": {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, css(blend(p.foil, WHITE, 0.55)));
      g.addColorStop(1, css(blend(p.foil, p.blush, 0.8)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const tones = [p.foil, blend(p.foil, WHITE, 0.55), p.blush, blend(p.blush, WHITE, 0.6), p.goldSoft, blend(p.foil, p.blushDeep, 0.6)];
      const n = Math.round((w * h) / 150);
      for (let i = 0; i < n; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const rx = 5 + rand() * 7;
        const ry = rx * (0.42 + rand() * 0.2);
        const tone = tones[Math.floor(rand() * tones.length)];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rand() * Math.PI);
        ctx.fillStyle = css(tone, 0.92);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = css(blend(tone, BLACK, 0.7), 0.35);
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath();
        ctx.moveTo(-rx * 0.7, 0);
        ctx.lineTo(rx * 0.7, 0);
        ctx.stroke();
        ctx.restore();
      }
      base = blend(p.foil, WHITE, 0.7);
      plate = true;
      break;
    }
    case "frost": {
      const tint = blend(p.card, WHITE, 0.55);
      const g = ctx.createLinearGradient(0, 0, w, h);
      // Nearly opaque: the date shows only as a faint ghost until wiped.
      g.addColorStop(0, css(blend(tint, WHITE, 0.6), 0.975));
      g.addColorStop(0.5, css(tint, 0.96));
      g.addColorStop(1, css(blend(tint, p.foil, 0.82), 0.975));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < Math.round((w * h) / 40); i++) {
        ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.22)" : "rgba(120,130,140,0.07)";
        ctx.fillRect(rand() * w, rand() * h, 1, 1);
      }
      for (let i = 0; i < 46; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 1 + rand() * 2.8;
        const dg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
        dg.addColorStop(0, "rgba(255,255,255,0.9)");
        dg.addColorStop(0.6, "rgba(255,255,255,0.25)");
        dg.addColorStop(1, "rgba(90,100,110,0.25)");
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      base = tint;
      break;
    }
    case "mirror": {
      const deep = blend(p.blushDeep, BLACK, 0.85);
      ctx.fillStyle = css(deep);
      ctx.fillRect(0, 0, w, h);
      const thread = p.foil;
      const step = 26;
      for (let row = 0, y = 8; y < h + step; row++, y += step * 0.866) {
        for (let x = row % 2 ? step / 2 : 0; x < w + step; x += step) {
          // thread ring and stitches
          ctx.strokeStyle = css(thread, 0.95);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(x, y, 7.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1;
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(a) * 8.4, y + Math.sin(a) * 8.4);
            ctx.lineTo(x + Math.cos(a) * 10.6, y + Math.sin(a) * 10.6);
            ctx.stroke();
          }
          // mirror
          const mg = ctx.createRadialGradient(x - 2, y - 2, 0.5, x, y, 6);
          mg.addColorStop(0, "#FFFFFF");
          mg.addColorStop(0.45, "#C9D0D8");
          mg.addColorStop(1, "#6E7883");
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(x, y, 5.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // little diamonds in the gaps
      ctx.fillStyle = css(blend(p.blush, WHITE, 0.7));
      for (let row = 0, y = 8 + step * 0.433; y < h + step; row++, y += step * 0.866) {
        for (let x = row % 2 ? 0 : step / 2; x < w + step; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, y - 2.6);
          ctx.lineTo(x + 2.6, y);
          ctx.lineTo(x, y + 2.6);
          ctx.lineTo(x - 2.6, y);
          ctx.fill();
        }
      }
      base = deep;
      plate = true;
      break;
    }
    case "brushed": {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, m * 0.72);
      g.addColorStop(0, css(blend(p.foil, WHITE, 0.6)));
      g.addColorStop(0.7, css(p.foil));
      g.addColorStop(1, css(blend(p.foil, BLACK, 0.7)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 0.7;
      for (let r = 2; r < Math.hypot(w, h) / 2; r += 1.3) {
        ctx.strokeStyle = rand() > 0.5 ? `rgba(255,255,255,${0.04 + rand() * 0.1})` : `rgba(0,0,0,${0.02 + rand() * 0.06})`;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // anisotropic highlight: two soft wedges
      for (const a0 of [-0.9, 2.24]) {
        const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, m * 0.7);
        hg.addColorStop(0, "rgba(255,255,255,0.32)");
        hg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, m, a0 - 0.3, a0 + 0.3);
        ctx.closePath();
        ctx.fill();
      }
      if (spec.round) {
        for (const [rr, dark] of [
          [0.47, true],
          [0.455, false],
          [0.36, true],
          [0.35, false],
        ] as [number, boolean][]) {
          ctx.strokeStyle = dark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.5)";
          ctx.lineWidth = dark ? 1.4 : 1;
          ctx.beginPath();
          ctx.arc(cx, cy, m * rr, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      base = blend(p.foil, WHITE, 0.8);
      break;
    }
    case "confetti": {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, css(p.foil));
      g.addColorStop(0.55, css(blend(p.foil, p.blush, 0.55)));
      g.addColorStop(1, css(p.blush));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const tones = [WHITE, p.foil, p.blush, blend(p.blush, WHITE, 0.5), p.goldSoft, blend(p.foil, WHITE, 0.4), darkest(p)];
      for (let i = 0; i < Math.round((w * h) / 210); i++) {
        ctx.save();
        ctx.translate(rand() * w, rand() * h);
        ctx.rotate(rand() * Math.PI);
        ctx.fillStyle = css(tones[Math.floor(rand() * tones.length)], 0.92);
        if (rand() > 0.35) ctx.fillRect(-1.6, -4, 3.2, 8);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      base = blend(p.foil, p.blush, 0.5);
      plate = true;
      break;
    }
    case "ink": {
      const deep = darkest(p);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, css(blend(deep, p.foil, 0.86)));
      g.addColorStop(1, css(blend(deep, BLACK, 0.8)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x <= w; x += 12) {
        ctx.fillStyle = css(p.foil, x % 48 === 0 ? 0.2 : 0.08);
        ctx.fillRect(x, 0, 1, h);
      }
      for (let y = 0; y <= h; y += 12) {
        ctx.fillStyle = css(p.foil, y % 48 === 0 ? 0.2 : 0.08);
        ctx.fillRect(0, y, w, 1);
      }
      // chip
      const chipX = o.isRtl ? w - w * 0.1 - 38 : w * 0.1;
      const chipY = h * 0.16;
      const cg = ctx.createLinearGradient(chipX, chipY, chipX + 38, chipY + 28);
      cg.addColorStop(0, css(blend(p.goldSoft, WHITE, 0.6)));
      cg.addColorStop(1, css(p.goldSoft));
      ctx.fillStyle = cg;
      roundRect(ctx, chipX, chipY, 38, 28, 5);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.3)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(chipX + 13, chipY);
      ctx.lineTo(chipX + 13, chipY + 28);
      ctx.moveTo(chipX + 25, chipY);
      ctx.lineTo(chipX + 25, chipY + 28);
      ctx.moveTo(chipX, chipY + 14);
      ctx.lineTo(chipX + 38, chipY + 14);
      ctx.stroke();
      // contactless arcs
      const ax = o.isRtl ? w * 0.12 : w * 0.88;
      ctx.strokeStyle = css(p.foil, 0.9);
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(ax - (o.isRtl ? -10 : 10), chipY + 14, 6 + i * 5, -0.7, 0.7);
        ctx.stroke();
      }
      // accent stripe
      ctx.fillStyle = css(p.foil);
      ctx.fillRect(0, h * 0.86, w, 3);
      base = blend(deep, p.foil, 0.86);
      break;
    }
    case "deco": {
      const deep = blend(darkest(p), BLACK, 0.7);
      ctx.fillStyle = css(deep);
      ctx.fillRect(0, 0, w, h);
      const ox = cx;
      const oy = h * 1.02;
      ctx.lineWidth = 1;
      for (let a = -Math.PI; a <= 0; a += Math.PI / 36) {
        ctx.strokeStyle = css(p.foil, 0.22);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a) * h * 2, oy + Math.sin(a) * h * 2);
        ctx.stroke();
      }
      for (let r = m * 0.18; r < h * 1.2; r += m * 0.16) {
        ctx.strokeStyle = css(p.foil, 0.3);
        ctx.beginPath();
        ctx.arc(ox, oy, r, Math.PI, 0);
        ctx.stroke();
      }
      ctx.strokeStyle = css(p.foil, 0.75);
      ctx.lineWidth = 1;
      ctx.strokeRect(8.5, 8.5, w - 17, h - 17);
      ctx.strokeStyle = css(p.foil, 0.4);
      ctx.strokeRect(12.5, 12.5, w - 25, h - 25);
      base = deep;
      plate = true;
      break;
    }
    case "dust": {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, css(blend(p.blushSoft, WHITE, 0.6)));
      g.addColorStop(1, css(blend(p.foil, WHITE, 0.75)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 6 + rand() * 18;
        const bg = ctx.createRadialGradient(x, y, 0, x, y, r);
        bg.addColorStop(0, `rgba(255,255,255,${0.35 + rand() * 0.3})`);
        bg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < Math.round((w * h) / 120); i++) {
        ctx.fillStyle = css(rand() > 0.5 ? p.foil : p.blush, 0.25 + rand() * 0.35);
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 0.5 + rand() * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      base = blend(p.blushSoft, WHITE, 0.7);
      break;
    }
  }

  // Shape-specific cover art.
  if (o.shape === "envelope") {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.02);
    ctx.lineTo(cx, h * 0.5);
    ctx.lineTo(w, h * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.02);
    ctx.lineTo(cx, h * 0.5);
    ctx.lineTo(w, h * 0.02);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.02 + 1.5);
    ctx.lineTo(cx, h * 0.5 + 1.5);
    ctx.lineTo(w, h * 0.02 + 1.5);
    ctx.stroke();
    if (o.texture !== "wax") paintSealEmblem(ctx, cx, h * 0.5, m * 0.17, p.foil, true, true);
  }
  if (o.shape === "ticket") {
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.81);
    ctx.lineTo(w * 0.94, h * 0.81);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (!o.noLabel) {
    const labelY = h * spec.labelY;
    const ink = bestInk(base, [p.ink, p.card, WHITE, { r: 26, g: 20, b: 18, a: 1 }]);
    drawLabel(ctx, w, labelY, w * spec.labelW, o.label, o.hint, ink, plate ? base : null, o.isRtl);
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Embossed eight-petal emblem (and a raised disc when `disc`). */
function paintSealEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tone: Rgba, ring: boolean, disc = false) {
  ctx.save();
  if (disc) {
    // A wax disc on an envelope flap.
    const dg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.1);
    dg.addColorStop(0, css(blend(tone, WHITE, 0.7)));
    dg.addColorStop(0.6, css(tone));
    dg.addColorStop(1, css(blend(tone, BLACK, 0.55)));
    ctx.fillStyle = dg;
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const rr = r * (1 + 0.05 * Math.sin(a * 7) + 0.03 * Math.sin(a * 11 + 1));
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.fill();
    ctx.shadowColor = "transparent";
    r *= 0.72;
  }
  const emboss = (draw: () => void) => {
    ctx.save();
    ctx.translate(1, 1.2);
    ctx.strokeStyle = "rgba(0,0,0,0.32)";
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    draw();
    ctx.restore();
    ctx.save();
    ctx.translate(-0.8, -0.8);
    ctx.strokeStyle = "rgba(255,255,255,0.38)";
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    draw();
    ctx.restore();
  };
  if (ring) {
    emboss(() => {
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  emboss(() => {
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.32, y + Math.sin(a) * r * 0.32, r * 0.3, r * 0.12, a, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  w: number,
  y: number,
  maxW: number,
  label: string,
  hint: string,
  ink: Rgba,
  plate: Rgba | null,
  isRtl: boolean,
) {
  const big = isRtl ? "bold 14px Amiri, serif" : '700 11px "DM Sans", sans-serif';
  const small = isRtl ? "13px Amiri, serif" : '500 10px "DM Sans", sans-serif';
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = big;
  if (!isRtl && "letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "1.6px";
  const tw = Math.min(maxW, ctx.measureText(label).width);
  ctx.font = small;
  const hw = Math.min(maxW, ctx.measureText(hint).width);
  if (plate) {
    const pw = Math.min(maxW + 16, Math.max(tw, hw) + 30);
    ctx.fillStyle = css(plate, 0.82);
    roundRect(ctx, w / 2 - pw / 2, y - 22, pw, 46, 23);
    ctx.fill();
    ctx.strokeStyle = css(ink, 0.22);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.fillStyle = css(ink);
  ctx.font = big;
  ctx.fillText(label, w / 2, y - 6, maxW);
  ctx.font = small;
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  ctx.globalAlpha = 0.8;
  ctx.fillText(hint, w / 2, y + 11, maxW);
  ctx.restore();
}

/** Draws a branching crack from (x, y). */
export function paintCrack(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seed: number) {
  const rand = rng(seed);
  const arms = 5 + Math.floor(rand() * 3);
  const segs: [number, number, number, number][] = [];
  const grow = (sx: number, sy: number, angle: number, len: number, depth: number) => {
    let px = sx;
    let py = sy;
    const steps = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < steps; i++) {
      const a = angle + (rand() - 0.5) * 0.7;
      const l = len / steps;
      const nx = px + Math.cos(a) * l;
      const ny = py + Math.sin(a) * l;
      segs.push([px, py, nx, ny]);
      if (depth < 1 && rand() > 0.72) grow(nx, ny, a + (rand() > 0.5 ? 0.7 : -0.7), len * 0.45, depth + 1);
      px = nx;
      py = ny;
    }
  };
  for (let i = 0; i < arms; i++) grow(x, y, (i / arms) * Math.PI * 2 + rand() * 0.6, size * (0.45 + rand() * 0.55), 0);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [pass, color, width, off] of [
    [0, "rgba(255,255,255,0.45)", 1.1, -0.8],
    [1, "rgba(0,0,0,0.55)", 1.5, 0],
  ] as [number, string, number, number][]) {
    void pass;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segs) {
      ctx.moveTo(x1 + off, y1 + off);
      ctx.lineTo(x2 + off, y2 + off);
    }
    ctx.stroke();
  }
  // impact pit
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.arc(x, y, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Shape path scaled to w × h (CSS px). */
export function shapePath2D(shape: ScratchShape, w: number, h: number): Path2D {
  const unit = new Path2D(SHAPES[shape].path);
  const out = new Path2D();
  out.addPath(unit, new DOMMatrix().scale(w, h));
  return out;
}

/** Grid of sample points (CSS px) inside the shape, for measuring how much is cleared. */
export function samplePoints(shape: ScratchShape, w: number, h: number, step = 8): [number, number][] {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return [];
  const path = shapePath2D(shape, w, h);
  const out: [number, number][] = [];
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      if (probe.isPointInPath(path, x, y)) out.push([x, y]);
    }
  }
  return out;
}

/** The point where a ray from the centre leaves the shape (CSS px). */
export function edgePoint(shape: ScratchShape, w: number, h: number, dx: number, dy: number): [number, number] {
  const probe = document.createElement("canvas").getContext("2d");
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  let last: [number, number] = [w / 2, h / 2];
  if (!probe) return [w / 2 + ux * w * 0.45, h / 2 + uy * h * 0.45];
  const path = shapePath2D(shape, w, h);
  for (let t = 0; t < Math.hypot(w, h); t += 1) {
    const x = w / 2 + ux * t;
    const y = h / 2 + uy * t;
    if (!probe.isPointInPath(path, x, y)) break;
    last = [x, y];
  }
  return last;
}

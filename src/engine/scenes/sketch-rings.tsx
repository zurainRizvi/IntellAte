"use client";

import { useMemo } from "react";
import { at, frame, mix, SceneRoot, sceneColors, seeded, vars, wobblyEllipse, type SceneColors } from "./shared";
import type { SceneProps } from "./types";

/*
 * Kangan — a rose-gold pencil-and-ink sketch. Two interlocked rings draw
 * themselves with a doubled, slightly wobbling line, a solitaire is faceted
 * in, then a stack of bangles is sketched beneath with hatching and
 * patterned bands. Sparkles pop when the drawing completes and keep glinting.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;

type Ell = { cx: number; cy: number; rx: number; ry: number; rot: number };

function ellPoint(e: Ell, a: number): [number, number] {
  const x = Math.cos(a) * e.rx;
  const y = Math.sin(a) * e.ry;
  const c = Math.cos(e.rot);
  const s = Math.sin(e.rot);
  return [e.cx + x * c - y * s, e.cy + x * s + y * c];
}

/** Arc of an ellipse between two angles as a path. */
function ellArc(e: Ell, a0: number, a1: number, steps = 24) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const [x, y] = ellPoint(e, a0 + ((a1 - a0) * i) / steps);
    d += `${i ? " L" : "M"}${r1(x)} ${r1(y)}`;
  }
  return d;
}

/** Short hatch strokes between an outer and inner ellipse over an angle range. */
function hatches(outer: Ell, inner: Ell, a0: number, a1: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
    const [x0, y0] = ellPoint(outer, a);
    const [x1, y1] = ellPoint(inner, a + 0.05);
    return `M${r1(x0)} ${r1(y0)} L${r1(x0 + (x1 - x0) * 0.8)} ${r1(y0 + (y1 - y0) * 0.8)}`;
  });
}

function Sketch({ d, c, t0, dur, w = 1.25, soft = false }: { d: string; c: SceneColors; t0: number; dur: number; w?: number; soft?: boolean }) {
  return (
    <path
      d={d}
      pathLength={1}
      className="scn-draw"
      fill="none"
      stroke={soft ? mix(c.gold, c.page, 0.42) : c.gold}
      strokeWidth={soft ? w * 0.55 : w}
      strokeLinecap="round"
      style={at(t0, dur)}
    />
  );
}

function Sparkle({ x, y, s, color, d, p }: { x: number; y: number; s: number; color: string; d: number; p: number }) {
  const k = s;
  return (
    <path
      d={`M${x} ${y - k} Q${x + k * 0.14} ${y - k * 0.14} ${x + k} ${y} Q${x + k * 0.14} ${y + k * 0.14} ${x} ${y + k} Q${x - k * 0.14} ${y + k * 0.14} ${x - k} ${y} Q${x - k * 0.14} ${y - k * 0.14} ${x} ${y - k}Z`}
      fill={color}
      className="scn-spark"
      style={vars({ "--d": `${d}s`, "--p": `${p}s` })}
    />
  );
}

/** Two interlocked rings with a solitaire, centred on (0,0). */
function Rings({ c, t0, seed }: { c: SceneColors; t0: number; seed: number }) {
  const g = useMemo(() => {
    const A: Ell = { cx: -30, cy: 4, rx: 70, ry: 50, rot: -0.28 };
    const B: Ell = { cx: 34, cy: 22, rx: 66, ry: 46, rot: 0.32 };
    const inset = (e: Ell, k: number): Ell => ({ ...e, rx: e.rx - k, ry: e.ry - k * 0.8 });
    const lines = (e: Ell, s: number) => [
      wobblyEllipse(e.cx, e.cy, e.rx, e.ry, e.rot, s, 1.3),
      wobblyEllipse(e.cx, e.cy, e.rx + 1.2, e.ry + 0.8, e.rot, s + 1, 1.8),
      wobblyEllipse(e.cx, e.cy, e.rx - 9, e.ry - 7.2, e.rot, s + 2, 1.1),
      wobblyEllipse(e.cx, e.cy, e.rx - 8, e.ry - 6.6, e.rot, s + 3, 1.6),
    ];
    const top = ellPoint(A, -Math.PI / 2 - 0.12);
    return {
      A: lines(A, seed),
      B: lines(B, seed + 10),
      hA: hatches(A, inset(A, 9), 0.25, 2.2, 13),
      hB: hatches(B, inset(B, 9), 0.6, 2.6, 13),
      top,
    };
  }, [seed]);
  const [dx, dy] = g.top;
  const gem = (
    <g transform={`translate(${r1(dx)} ${r1(dy - 2)}) rotate(-16) scale(1.35)`}>
      {/* prongs */}
      <Sketch d="M-7 2 L-9 -8 M7 2 L9 -8 M0 3 L0 -6" c={c} t0={t0 + 3} dur={0.6} w={1} />
      {/* crown & pavilion */}
      <Sketch d="M-14 -10 L-8 -18 H8 L14 -10 L0 6 Z" c={c} t0={t0 + 3.2} dur={1.1} w={1.2} />
      <Sketch d="M-14 -10 H14 M-8 -18 L-4 -10 L0 -18 L4 -10 L8 -18 M-4 -10 L0 6 L4 -10" c={c} t0={t0 + 3.8} dur={0.9} w={0.7} soft />
    </g>
  );
  return (
    <g>
      <defs>
        <radialGradient id={`wash${seed}`}>
          <stop offset="0" stopColor={c.blushSoft} stopOpacity={0.75} />
          <stop offset="0.6" stopColor={c.blushSoft} stopOpacity={0.35} />
          <stop offset="1" stopColor={c.blushSoft} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={4} cy={14} rx={135} ry={96} fill={`url(#wash${seed})`} className="scn-fade" style={at(t0, 2)} />
      {g.A.map((d, i) => (
        <Sketch key={`a${i}`} d={d} c={c} t0={t0 + 0.2 + (i % 2) * 0.35 + (i > 1 ? 0.5 : 0)} dur={1.8} soft={i % 2 === 1} />
      ))}
      {g.B.map((d, i) => (
        <Sketch key={`b${i}`} d={d} c={c} t0={t0 + 1.1 + (i % 2) * 0.35 + (i > 1 ? 0.5 : 0)} dur={1.8} soft={i % 2 === 1} />
      ))}
      {[...g.hA, ...g.hB].map((d, i) => (
        <Sketch key={`h${i}`} d={d} c={c} t0={t0 + 2.6 + i * 0.03} dur={0.3} w={0.9} soft />
      ))}
      {gem}
      <Sparkle x={r1(dx + 12)} y={r1(dy - 30)} s={7} color={c.goldSoft} d={t0 + 5.4} p={3.2} />
      <Sparkle x={r1(dx - 16)} y={r1(dy - 22)} s={4} color={c.gold} d={t0 + 5.6} p={2.6} />
      <Sparkle x={88} y={-24} s={5} color={c.goldSoft} d={t0 + 5.8} p={3.8} />
    </g>
  );
}

/** A stack of bangles seen from slightly above, centred on (0,0). */
function Bangles({ c, t0, seed, count = 6 }: { c: SceneColors; t0: number; seed: number; count?: number }) {
  const g = useMemo(() => {
    const rnd = seeded(seed);
    return Array.from({ length: count }, (_, i) => {
      const e: Ell = { cx: (rnd() - 0.5) * 6, cy: -((count - 1) * 9) + i * 18, rx: 92, ry: 23, rot: (rnd() - 0.5) * 0.05 };
      const band: Ell = { ...e, cy: e.cy + 6 };
      const style = i % 3;
      const front = ellArc(band, 0.15, Math.PI - 0.15, 30);
      // decoration on the band between the top edge and the lower front edge
      const deco: string[] = [];
      if (style === 0) {
        // zigzag
        let d = "";
        for (let k = 0; k <= 22; k++) {
          const a = 0.25 + ((Math.PI - 0.5) * k) / 22;
          const [x, y] = ellPoint({ ...e, cy: e.cy + (k % 2 ? 5 : 1.5) }, a);
          d += `${k ? " L" : "M"}${r1(x)} ${r1(y)}`;
        }
        deco.push(d);
      }
      const dots =
        style === 1
          ? Array.from({ length: 13 }, (_, k) => ellPoint({ ...e, cy: e.cy + 3.2 }, 0.3 + ((Math.PI - 0.6) * k) / 12))
          : [];
      return {
        outer: wobblyEllipse(e.cx, e.cy, e.rx, e.ry, e.rot, seed + i * 7, 1.1, 0.25),
        ghost: wobblyEllipse(e.cx, e.cy, e.rx + 1, e.ry + 0.6, e.rot, seed + i * 7 + 3, 1.6, 0.2),
        front,
        sides: `M${r1(ellPoint(e, 0.02)[0])} ${r1(ellPoint(e, 0.02)[1])} l0 6 M${r1(ellPoint(e, Math.PI - 0.02)[0])} ${r1(ellPoint(e, Math.PI - 0.02)[1])} l0 6`,
        deco,
        dots,
      };
    });
  }, [seed, count]);
  return (
    <g>
      <ellipse cx={0} cy={(count - 1) * 9 + 30} rx={104} ry={14} fill={c.gold} opacity={0.08} className="scn-fade" style={at(t0, 1.6)} />
      {g.map((b, i) => {
        const d0 = t0 + i * 0.32;
        return (
          <g key={i}>
            <Sketch d={b.outer} c={c} t0={d0} dur={1.3} w={1.15} />
            <Sketch d={b.ghost} c={c} t0={d0 + 0.2} dur={1.3} soft />
            <Sketch d={b.front} c={c} t0={d0 + 0.6} dur={0.9} w={1.15} />
            <Sketch d={b.sides} c={c} t0={d0 + 0.6} dur={0.3} w={1} />
            {b.deco.map((d, k) => (
              <Sketch key={k} d={d} c={c} t0={d0 + 1.2} dur={1} w={0.7} soft />
            ))}
            {b.dots.map(([x, y], k) => (
              <circle key={k} cx={r1(x)} cy={r1(y)} r={1.1} fill={c.gold} className="scn-pop" style={at(d0 + 1.1 + k * 0.04, 0.4)} />
            ))}
          </g>
        );
      })}
      <Sparkle x={-70} y={-(count - 1) * 9 - 10} s={6} color={c.goldSoft} d={t0 + count * 0.32 + 1.6} p={3.6} />
      <Sparkle x={62} y={(count - 1) * 9 + 14} s={4.5} color={c.gold} d={t0 + count * 0.32 + 1.9} p={2.9} />
    </g>
  );
}

/** A hand-drawn double-rule frame with small sprig flourishes in two corners. */
function Frame({ c, w, h }: { c: SceneColors; w: number; h: number }) {
  const m = 22;
  const rect = (o: number, seed: number) => {
    const rnd = seeded(seed);
    const j = () => (rnd() - 0.5) * 2.2;
    return `M${m + o + j()} ${m + o + j()} L${w - m - o + j()} ${m + o + j()} L${w - m - o + j()} ${h - m - o + j()} L${m + o + j()} ${h - m - o + j()} Z`;
  };
  const sprig = (x: number, y: number, sx: number, sy: number, t0: number) => (
    <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
      <Sketch d="M0 0 C18 6 34 20 42 40" c={c} t0={t0} dur={1} w={1} />
      {[0.25, 0.5, 0.75].map((t, i) => {
        const px = 42 * t * t + 18 * t * (1 - t) * 2;
        const py = 40 * t * t + 6 * t * (1 - t) * 2 + 0;
        return <Sketch key={i} d={`M${r1(px)} ${r1(py)} q8 -10 18 -6 q-8 8 -18 6 Z`} c={c} t0={t0 + 0.4 + i * 0.2} dur={0.6} w={0.8} />;
      })}
      <circle cx={44} cy={44} r={2.4} fill="none" stroke={c.gold} strokeWidth={0.9} className="scn-pop" style={at(t0 + 1, 0.5)} />
    </g>
  );
  return (
    <g>
      <Sketch d={rect(0, 3)} c={c} t0={0} dur={2.4} w={0.9} />
      <Sketch d={rect(5, 4)} c={c} t0={0.3} dur={2.4} soft />
      {sprig(m + 10, m + 10, 1, 1, 1.6)}
      {sprig(w - m - 10, h - m - 10, -1, -1, 1.8)}
    </g>
  );
}

export default function SketchRings({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const { w, h } = frame(slot);
  const flip = eventIndex % 2 === 1;

  const bg = `radial-gradient(ellipse 100% 70% at 50% 35%, ${mix(c.page, "#FFFFFF", 0.45)} 0%, ${c.page} 50%, ${c.pageDeep} 100%)`;

  return (
    <SceneRoot kind="rings" slot={slot} playing={playing} reducedMotion={reducedMotion} background={bg}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
        {slot === "opening" && (
          <>
            <Frame c={c} w={w} h={h} />
            <g transform="translate(195 300) scale(1.5)">
              <Rings c={c} t0={0.5} seed={11} />
            </g>
            <g transform="translate(195 615) scale(1.3)">
              <Bangles c={c} t0={3.4} seed={21} />
            </g>
          </>
        )}
        {slot === "hero" && (
          <g opacity={0.6}>
            <g transform="translate(250 120) scale(0.62) rotate(-8)">
              <Rings c={c} t0={0.2} seed={12} />
            </g>
            <g transform="translate(120 760) scale(0.72) rotate(4)">
              <Bangles c={c} t0={1.6} seed={22} count={4} />
            </g>
          </g>
        )}
        {slot === "event" && (
          <>
            <g transform={`translate(${flip ? 280 : 120} 122) scale(0.78)`}>
              <Rings c={c} t0={0.2} seed={13 + eventIndex} />
            </g>
            <g transform={`translate(${flip ? 112 : 290} 132) scale(0.66)`}>
              <Bangles c={c} t0={1.8} seed={23 + eventIndex} count={5} />
            </g>
          </>
        )}
      </svg>
    </SceneRoot>
  );
}

"use client";

import { useId, useMemo } from "react";
import { at, frame, mix, SceneRoot, sceneColors, seeded, vars, type SceneColors } from "./shared";
import type { SceneProps } from "./types";

/*
 * Chandi Saal — a silver pencil sketch under a moonlit teal sky. A fine rule
 * splits the frame into "then" and "now". On the left the couple is sketched
 * in loose doubled silver pencil with hatching (2002); on the right the same
 * couple, standing closer, is drawn in one clean confident moon-white line
 * (2027). A silver thread then arcs from one pair of joined hands to the
 * other. Faces are left as simple ovals.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Figure paths in a 120×260 box, feet at y=256. `hand` is where the hands meet. */
function figures(now: boolean) {
  const hx = now ? 54 : 60;
  const man = [
    "M30 9 C37 9 41 15 41 22 C41 30 36 35 30 35 C24 35 19 30 19 22 C19 15 23 9 30 9 Z",
    "M25 34 L25 41 M35 34 L35 41",
    "M25 41 C17 43 12 48 11 57 L8 120 C7 150 9 176 12 196 L48 196 C51 176 53 150 52 120 L49 57 C48 48 43 43 35 41",
    "M25 41 L30 51 L35 41 M30 51 L30 190",
    "M18 196 L19 255 M41 196 L40 255 M13 255 H24 M36 255 H46",
    "M12 60 C7 92 7 118 10 142",
    `M48 60 C53 92 ${hx - 4} 118 ${hx} 136`,
  ];
  const woman = [
    "M88 18 C95 18 99 24 99 31 C99 38 94 43 88 43 C82 43 77 38 77 31 C77 24 81 18 88 18 Z",
    // dupatta over the head, falling behind
    "M74 40 C72 18 80 10 89 10 C99 10 105 18 103 40 C107 72 111 112 109 152",
    // dupatta across the chest
    "M77 46 C84 64 98 68 107 58",
    // kameez / flowing silhouette
    "M81 45 C75 49 72 57 72 67 L69 150 C67 190 63 226 59 256 L115 256 C111 226 107 190 105 150 L103 67 C103 57 99 49 94 45",
    // hem border
    "M61 238 C78 243 98 243 113 238",
    `M73 64 C69 92 ${hx + 6} 116 ${hx + 1} 137`,
    "M103 64 C108 92 109 118 106 142",
  ];
  return { man, woman, hand: [hx, 137] as [number, number] };
}

/** Pencil hatching along the coat and the dupatta's fall. */
const HATCH = [
  ...Array.from({ length: 12 }, (_, i) => `M${12 + (i > 8 ? 1 : 0)} ${72 + i * 10} l6 -6`),
  ...Array.from({ length: 9 }, (_, i) => `M${103 + i * 0.3} ${70 + i * 9} l5 -5`),
  "M64 250 l6 -6 M72 250 l6 -6 M80 250 l6 -6 M88 250 l6 -6 M96 250 l6 -6 M104 250 l6 -6",
];

function Couple({ c, now, t0, x, y, s }: { c: SceneColors; now: boolean; t0: number; x: number; y: number; s: number }) {
  const f = figures(now);
  const silver = c.gold;
  const moon = c.page;
  const paths = [...f.man, ...f.woman];
  const step = now ? 0.16 : 0.2;
  const wmn = now ? "translate(-8 2) rotate(-3 88 256)" : undefined;
  const body = (list: string[], offset: number, base: number) =>
    list.map((d, i) => {
      const delay = t0 + (base + i) * step;
      if (now) {
        return (
          <path key={i} d={d} pathLength={1} className="scn-draw" stroke={moon} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" style={at(delay, 1.2)} />
        );
      }
      return (
        <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={d} pathLength={1} className="scn-draw" stroke={silver} strokeWidth={1} opacity={0.9} style={at(delay, 1.3)} />
          <path
            d={d}
            pathLength={1}
            className="scn-draw"
            stroke={silver}
            strokeWidth={0.6}
            opacity={0.55}
            transform={`translate(${0.9 + offset * 0.2} ${0.6 - offset * 0.3}) rotate(${0.6 - offset * 0.4} 60 130)`}
            style={at(delay + 0.25, 1.3)}
          />
        </g>
      );
    });
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {now && (
        // a soft moonlit wash under the dupatta
        <path d={f.woman[1] + " L109 152 C100 150 90 120 77 46 Z"} transform={wmn} fill={moon} opacity={0.1} className="scn-fade" style={at(t0 + 1.6, 1.4)} />
      )}
      {body(f.man, 0, 0)}
      <g transform={wmn}>{body(f.woman, 1, f.man.length - 2)}</g>
      {!now &&
        HATCH.map((d, i) => (
          <path
            key={`h${i}`}
            d={d}
            pathLength={1}
            className="scn-draw"
            stroke={silver}
            strokeWidth={0.6}
            opacity={0.6}
            fill="none"
            strokeLinecap="round"
            style={at(t0 + paths.length * step * 0.6 + i * 0.04, 0.3)}
          />
        ))}
      {now &&
        [70, 80, 90, 100].map((hx, i) => (
          <circle key={hx} cx={hx - 4} cy={246} r={1.2} fill={moon} transform={wmn} className="scn-pop" style={at(t0 + paths.length * step + i * 0.08, 0.5)} />
        ))}
      {/* ground */}
      <path
        d={now ? "M-6 257 H126" : "M-4 257 C30 255 60 258 90 256 S120 257 124 256"}
        pathLength={1}
        className="scn-draw"
        stroke={now ? moon : silver}
        strokeWidth={now ? 1 : 0.8}
        opacity={0.6}
        fill="none"
        style={at(t0 - 0.2, 1.2)}
      />
    </g>
  );
}

export default function SketchCouple({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const { w, h } = frame(slot);
  const id = useId().replace(/:/g, "");
  const ev = slot === "event";
  const hero = slot === "hero";

  const L = ev
    ? { couple: 0.62, y: 62, lx: 78, rx: 248, moon: { x: eventIndex % 2 ? 356 : 44, y: 42, r: 16 }, div: [40, 236] as [number, number] }
    : hero
      ? { couple: 0.62, y: 640, lx: 70, rx: 245, moon: { x: 300, y: 110, r: 30 }, div: [620, 800] as [number, number] }
      : { couple: 1.08, y: 452, lx: 30, rx: 228, moon: { x: 195, y: 160, r: 44 }, div: [290, 760] as [number, number] };

  const f0 = figures(false).hand;
  const f1 = figures(true).hand;
  const hand0: [number, number] = [L.lx + f0[0] * L.couple, L.y + f0[1] * L.couple];
  const hand1: [number, number] = [L.rx + f1[0] * L.couple, L.y + f1[1] * L.couple];
  const peakY = Math.min(hand0[1], hand1[1]) - (ev ? 70 : hero ? 110 : 190);
  const arc = `M${r1(hand0[0])} ${r1(hand0[1])} C${r1(hand0[0] + 20)} ${r1(peakY)} ${r1(hand1[0] - 20)} ${r1(peakY)} ${r1(hand1[0])} ${r1(hand1[1])}`;
  const apex: [number, number] = [(hand0[0] + hand1[0]) / 2, hand0[1] + (peakY - hand0[1]) * 0.75];

  const stars = useMemo(() => {
    const rnd = seeded(41 + eventIndex);
    return Array.from({ length: ev ? 14 : 26 }, () => ({
      x: rnd() * w,
      y: rnd() * h * (ev ? 0.6 : 0.42),
      r: 0.5 + rnd() * 0.9,
      p: 2.5 + rnd() * 4,
      i: rnd() * 4,
    }));
  }, [ev, w, h, eventIndex]);

  const t0 = ev ? 0.4 : hero ? 0.3 : 1.1;
  const t1 = ev ? 2.2 : hero ? 2 : 3.6;
  const tArc = ev ? 4.4 : hero ? 4.2 : 6.4;

  const sky = `linear-gradient(180deg, ${mix(c.blushDeep, c.ink, 0.55)} 0%, ${c.blushDeep} 55%, ${mix(c.blushDeep, c.blush, 0.45)} 100%)`;

  return (
    <SceneRoot kind="couple" slot={slot} playing={playing} reducedMotion={reducedMotion} background={sky}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`moon${id}`}>
            <stop offset="0" stopColor={c.page} stopOpacity={0.5} />
            <stop offset="0.4" stopColor={c.page} stopOpacity={0.14} />
            <stop offset="1" stopColor={c.page} stopOpacity={0} />
          </radialGradient>
        </defs>
        <g opacity={hero ? 0.75 : 1}>
          {stars.map((s, i) => (
            <circle key={i} cx={r1(s.x)} cy={r1(s.y)} r={s.r} fill={c.page} className="scn-twinkle" style={vars({ "--p": `${s.p}s`, "--i": `${s.i}s`, "--lo": 0.2 })} />
          ))}
          <g className="scn-moon-glow">
            <circle cx={L.moon.x} cy={L.moon.y} r={L.moon.r * 4} fill={`url(#moon${id})`} />
            <circle cx={L.moon.x} cy={L.moon.y} r={L.moon.r} fill={mix(c.page, c.gold, 0.12)} />
            <circle cx={L.moon.x - L.moon.r * 0.3} cy={L.moon.y - L.moon.r * 0.2} r={L.moon.r * 0.22} fill={mix(c.page, c.gold, 0.35)} opacity={0.6} />
            <circle cx={L.moon.x + L.moon.r * 0.35} cy={L.moon.y + L.moon.r * 0.3} r={L.moon.r * 0.13} fill={mix(c.page, c.gold, 0.35)} opacity={0.5} />
          </g>

          {/* then | now divider */}
          <g stroke={c.gold} fill="none" strokeLinecap="round">
            <path d={`M${w / 2} ${L.div[0]} V${L.div[1]}`} pathLength={1} className="scn-draw" strokeWidth={0.7} opacity={0.7} style={at(t0 - 0.5, 1.6)} />
            <path
              d={`M${w / 2} ${(L.div[0] + L.div[1]) / 2 - 5} l5 5 l-5 5 l-5 -5 Z`}
              fill={c.blushDeep}
              strokeWidth={0.8}
              className="scn-pop"
              style={at(t0 + 0.6, 0.6)}
            />
          </g>

          <Couple c={c} now={false} t0={t0} x={L.lx} y={L.y} s={L.couple} />
          <Couple c={c} now t0={t1} x={L.rx} y={L.y} s={L.couple} />

          {/* the silver thread of twenty-five years */}
          <path d={arc} pathLength={1} className="scn-draw" stroke={c.goldSoft} strokeWidth={0.9} fill="none" strokeLinecap="round" style={at(tArc, 1.8)} />
          <path
            d={`M${r1(apex[0])} ${r1(apex[1] - 7)} Q${r1(apex[0] + 1)} ${r1(apex[1] - 1)} ${r1(apex[0] + 7)} ${r1(apex[1])} Q${r1(apex[0] + 1)} ${r1(apex[1] + 1)} ${r1(apex[0])} ${r1(apex[1] + 7)} Q${r1(apex[0] - 1)} ${r1(apex[1] + 1)} ${r1(apex[0] - 7)} ${r1(apex[1])} Q${r1(apex[0] - 1)} ${r1(apex[1] - 1)} ${r1(apex[0])} ${r1(apex[1] - 7)}Z`}
            fill={c.page}
            className="scn-pop"
            style={at(tArc + 1.3, 0.7)}
          />
        </g>
      </svg>
    </SceneRoot>
  );
}

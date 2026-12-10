"use client";

import { useId, useMemo, type ReactNode } from "react";
import { at, frame, mix, SceneRoot, sceneColors, seeded, vars, alpha, type SceneColors } from "./shared";
import type { SceneProps } from "./types";

/*
 * Pehli Kiran — a layered paper-cut crib mobile at dawn. The sky warms from
 * dawn blue to peach as the sun rises behind paper hills, then the mobile
 * drops in on its thread and settles into a gentle sway: crescent moon,
 * stars, a cloud and a little bird whose wings slowly beat. Each paper piece
 * carries a soft offset shadow and a stitched inner edge.
 */

const SHADOW = { x: 3, y: 5 };

/** A paper piece: offset shadow, fill, and a stitched inner outline. */
function Paper({ d, fill, c, stitch = true }: { d: string; fill: string; c: SceneColors; stitch?: boolean }) {
  return (
    <g>
      <path d={d} fill={alpha(c.ink, 0.13)} transform={`translate(${SHADOW.x} ${SHADOW.y})`} />
      <path d={d} fill={fill} />
      {stitch && (
        <path
          d={d}
          fill="none"
          stroke={mix(fill, "#FFFFFF", 0.65)}
          strokeWidth={1.1}
          strokeDasharray="2.4 2.6"
          strokeLinecap="round"
          transform="scale(0.8)"
        />
      )}
    </g>
  );
}

const MOON = "M14 -40 A40 40 0 0 0 14 40 A10 40 0 0 1 14 -40 Z";
const CLOUD = "M-34 12 A13 13 0 0 1 -26 -11 A19 19 0 0 1 8 -18 A15 15 0 0 1 32 -2 A12 12 0 0 1 30 14 Z";

function starPath(r: number, k = 0.48) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * k : r;
    d += `${i ? " L" : "M"}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`;
  }
  return d + " Z";
}

function Bird({ c, flapDelay }: { c: SceneColors; flapDelay: number }) {
  const body = "M-26 4 C-22 -12 0 -16 14 -8 C20 -16 28 -14 30 -8 L38 -6 L30 -3 C28 8 14 16 -2 14 C-12 13 -20 10 -26 4 Z";
  return (
    <g>
      <Paper d={body} fill={c.blush} c={c} />
      {/* tail */}
      <path d="M-24 4 L-40 -6 L-36 6 L-40 14 Z" fill={mix(c.blush, c.ink, 0.15)} />
      {/* eye */}
      <circle cx={22} cy={-7} r={1.8} fill={c.ink} />
      {/* wing beats from its root */}
      <g transform="translate(2 -4)">
        <path
          d="M-14 0 C-12 -22 6 -34 14 -30 C10 -18 6 -6 10 0 Z"
          fill={mix(c.blush, c.page, 0.42)}
          className="scn-flap"
          style={vars({ "--p": "1.4s", "--i": `${flapDelay}s` })}
        />
      </g>
    </g>
  );
}

type Piece = { x: number; len: number; node: ReactNode; sway: number; period: number };

/** The mobile, hook at local (0,0). */
function Mobile({ c, t0, small = false }: { c: SceneColors; t0: number; small?: boolean }) {
  const hoopY = 104;
  const pieces: Piece[] = [
    { x: -100, len: 110, sway: 6, period: 3.6, node: <Paper d={starPath(20)} fill={c.page} c={c} /> },
    { x: -52, len: 190, sway: 4, period: 4.4, node: <Paper d={CLOUD} fill={mix(c.page, c.blushSoft, 0.35)} c={c} /> },
    { x: 0, len: 250, sway: 3, period: 5.2, node: <Paper d={MOON} fill={mix(c.goldSoft, c.gold, 0.6)} c={c} /> },
    { x: 54, len: 170, sway: 5, period: 4, node: <Bird c={c} flapDelay={t0 + 2.4} /> },
    { x: 100, len: 120, sway: 6.5, period: 3.3, node: <Paper d={starPath(17)} fill={mix(c.goldSoft, c.page, 0.2)} c={c} /> },
  ];
  const wood = mix(c.gold, c.ink, 0.25);
  const thread = alpha(c.ink, 0.35);
  return (
    <g className="scn-drop" style={vars({ "--d": `${t0}s`, "--t": "2.2s", "--dy": small ? "180px" : "320px" })}>
      <g className="scn-sway" style={vars({ "--a": "1.4deg", "--p": "7.5s", "--i": `${t0 + 2}s`, transformOrigin: "0 0" })}>
        <line x1={0} y1={-400} x2={0} y2={hoopY} stroke={thread} strokeWidth={0.9} />
        {/* hoop back edge */}
        <path d={`M-112 ${hoopY} A112 13 0 0 1 112 ${hoopY}`} fill="none" stroke={mix(wood, c.page, 0.3)} strokeWidth={3} />
        {[-112, 112].map((x) => (
          <line key={x} x1={0} y1={hoopY - 38} x2={x} y2={hoopY} stroke={thread} strokeWidth={0.8} />
        ))}
        {pieces.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${hoopY + 8})`}>
            <g
              className="scn-sway"
              style={vars({ "--a": `${p.sway}deg`, "--p": `${p.period}s`, "--i": `${t0 + 1.2 + i * 0.3}s`, transformOrigin: "0 0" })}
            >
              <line x1={0} y1={0} x2={0} y2={p.len - 30} stroke={thread} strokeWidth={0.8} />
              <g transform={`translate(0 ${p.len})`}>{p.node}</g>
            </g>
          </g>
        ))}
        {/* hoop front edge + beads */}
        <path d={`M-112 ${hoopY} A112 13 0 0 0 112 ${hoopY}`} fill="none" stroke={wood} strokeWidth={3.4} strokeLinecap="round" />
        {[-80, -26, 26, 80].map((x) => (
          <circle key={x} cx={x} cy={hoopY + 11} r={3.4} fill={i2c(c, x)} />
        ))}
        <circle cx={0} cy={hoopY - 38} r={4} fill={wood} />
      </g>
    </g>
  );
}

const i2c = (c: SceneColors, x: number) => (x < 0 ? (x < -50 ? c.blush : c.goldSoft) : x < 50 ? c.page : c.gold);

/** Scalloped paper hill edge across the width at baseline y. */
function hill(w: number, h: number, y: number, bump: number, seed: number) {
  const rnd = seeded(seed);
  let d = `M-10 ${h + 10} L-10 ${y}`;
  let x = -10;
  while (x < w + 10) {
    const span = bump * (1.3 + rnd() * 0.9);
    const rise = bump * (0.16 + rnd() * 0.14);
    d += ` Q${(x + span / 2).toFixed(1)} ${(y - rise * 2).toFixed(1)} ${(x + span).toFixed(1)} ${y.toFixed(1)}`;
    x += span;
  }
  return d + ` L${w + 10} ${h + 10} Z`;
}

export default function PapercutMobile({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const { w, h } = frame(slot);
  const id = useId().replace(/:/g, "");
  const ev = slot === "event";
  const hero = slot === "hero";

  const stars = useMemo(() => {
    const rnd = seeded(5 + eventIndex);
    return Array.from({ length: ev ? 6 : 12 }, () => ({
      x: 20 + rnd() * (w - 40),
      y: 20 + rnd() * h * (ev ? 0.45 : 0.4),
      r: 3 + rnd() * 3,
      p: 3 + rnd() * 3,
      i: rnd() * 3,
    }));
  }, [ev, w, h, eventIndex]);

  const hills = ev
    ? [
        { y: h - 50, bump: 60, fill: mix(c.blushSoft, c.page, 0.45), seed: 1 },
        { y: h - 30, bump: 50, fill: c.page, seed: 2 },
        { y: h - 12, bump: 42, fill: mix(c.goldSoft, c.page, 0.45), seed: 3 },
      ]
    : [
        { y: h - 150, bump: 110, fill: mix(c.blushSoft, c.page, 0.45), seed: 1 },
        { y: h - 95, bump: 90, fill: c.page, seed: 2 },
        { y: h - 40, bump: 80, fill: mix(c.goldSoft, c.page, 0.45), seed: 3 },
      ];

  const mob = ev
    ? { x: [200, 130, 270, 200][eventIndex % 4], y: -22, s: 0.5 }
    : hero
      ? { x: 290, y: -10, s: 0.62 }
      : { x: 195, y: 0, s: 1.32 };

  const sky = `linear-gradient(180deg, ${c.blushSoft} 0%, ${mix(c.blushSoft, c.goldSoft, 0.45)} 52%, ${c.goldSoft} 100%)`;

  return (
    <SceneRoot kind="paper" slot={slot} playing={playing} reducedMotion={reducedMotion} background={sky}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`sun${id}`}>
            <stop offset="0" stopColor={mix(c.goldSoft, "#FFFFFF", 0.55)} stopOpacity={0.95} />
            <stop offset="0.35" stopColor={c.goldSoft} stopOpacity={0.6} />
            <stop offset="1" stopColor={c.goldSoft} stopOpacity={0} />
          </radialGradient>
        </defs>
        <g className="scn-sun" style={vars({ "--dy": `${ev ? 60 : 160}px` })}>
          <circle cx={ev ? w * 0.7 : w / 2} cy={ev ? h - 40 : h - 150} r={ev ? 150 : 300} fill={`url(#sun${id})`} />
          <circle cx={ev ? w * 0.7 : w / 2} cy={ev ? h - 40 : h - 150} r={ev ? 26 : 50} fill={mix(c.goldSoft, "#FFFFFF", 0.4)} />
        </g>

        {/* paper stars in the sky */}
        {stars.map((s, i) => (
          <path
            key={i}
            d={starPath(s.r, 0.5)}
            transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}
            fill={c.page}
            className="scn-twinkle"
            style={vars({ "--p": `${s.p}s`, "--i": `${s.i}s`, "--lo": 0.45 })}
          />
        ))}

        {/* drifting paper clouds */}
        {!ev &&
          [
            { x: 70, y: hero ? 300 : 520, s: 0.9, fx: 18 },
            { x: 320, y: hero ? 560 : 610, s: 0.7, fx: -14 },
          ].map((cl, i) => (
            <g key={i} transform={`translate(${cl.x} ${cl.y}) scale(${cl.s})`}>
              <g className="scn-fade" style={at(0.8 + i * 0.4, 1.6)}>
                <g className="scn-float" style={vars({ "--fx": `${cl.fx}px`, "--fy": "0px", "--p": `${9 + i * 3}s` })}>
                  <Paper d={CLOUD} fill={c.page} c={c} stitch={false} />
                </g>
              </g>
            </g>
          ))}

        {/* paper hills */}
        {hills.map((l, i) => (
          <g key={i} className="scn-rise" style={at(0.3 + i * 0.3, 1.8, { "--dy": `${80 + i * 30}px` })}>
            <path d={hill(w, h, l.y, l.bump, l.seed)} fill={alpha(c.ink, 0.1)} transform="translate(0 -5)" />
            <path d={hill(w, h, l.y, l.bump, l.seed)} fill={l.fill} />
          </g>
        ))}

        <g transform={`translate(${mob.x} ${mob.y}) scale(${mob.s})`} opacity={hero ? 0.85 : 1}>
          <Mobile c={c} t0={ev ? 0.6 : 1.2} small={ev} />
        </g>
      </svg>
    </SceneRoot>
  );
}

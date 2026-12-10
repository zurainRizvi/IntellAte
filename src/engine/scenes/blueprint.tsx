"use client";

import { useId } from "react";
import { alpha, at, frame, mix, SceneRoot, sceneColors, vars, type SceneColors } from "./shared";
import type { SceneProps } from "./types";

/*
 * Northbeam Opening — a blueprint that draws itself, then becomes the
 * building. On a gridded blueprint sheet the elevation of a modern building
 * strokes in white: ground line, massing, floor plates, curtain-wall grid,
 * entrance canopy, then dimension strings and level markers. The façade then
 * wipes up into a rendered elevation in paper, glass and brass while the
 * linework settles back. Idle: a scan line passes and a few windows light up.
 */

const BAYS = [70, 120, 170, 220, 270, 320];
const FLOORS = [680, 593, 506, 420];

/** Building linework in local coordinates (~ x 30..350, y 320..720). */
function Lines({ c, t0, dims = true }: { c: SceneColors; t0: number; dims?: boolean }) {
  const ln = c.page;
  const soft = alpha(c.page, 0.55);
  const L = (d: string, delay: number, dur = 1, w = 1.1, color = ln) => (
    <path d={d} pathLength={1} className="scn-draw" stroke={color} strokeWidth={w} fill="none" strokeLinecap="square" style={at(t0 + delay, dur)} />
  );
  const windows: string[] = [];
  for (let f = 0; f < 3; f++) {
    for (let b = 0; b < 5; b++) {
      if (f === 0 && (b === 2 || b === 1)) continue; // entrance bays
      const x0 = BAYS[b] + 7;
      const y0 = FLOORS[f + 1] + 9;
      const y1 = FLOORS[f] - 9;
      windows.push(`M${x0} ${y0} H${x0 + 36} V${y1} H${x0} Z M${x0 + 18} ${y0} V${y1}`);
    }
  }
  return (
    <g strokeLinejoin="miter">
      {/* ground and earth hatch */}
      {L("M18 680 H372", 0, 1.2, 1.4)}
      <g stroke={soft} strokeWidth={0.6}>
        {Array.from({ length: 22 }, (_, i) => (
          <path key={i} d={`M${26 + i * 16} 690 l10 -10`} pathLength={1} className="scn-draw" style={at(t0 + 0.6 + i * 0.02, 0.3)} />
        ))}
      </g>
      {/* massing */}
      {L("M70 680 V420 H320 V680", 0.6, 1.6, 1.4)}
      {L("M50 420 V350 H260 V420", 1.4, 1.2, 1.4)}
      {L("M260 350 V328 H302 V420", 1.8, 0.9, 1.2)}
      {/* floor plates */}
      {L("M70 593 H320 M70 506 H320", 2.2, 1)}
      {L("M58 362 H252 M58 408 H252", 2.4, 0.9, 0.7, soft)}
      {/* fins at bay lines */}
      <g>
        {BAYS.slice(1, -1).map((x, i) => (
          <path key={x} d={`M${x} 420 V${x === 120 || x === 170 ? 612 : 680}`} pathLength={1} className="scn-draw" stroke={soft} strokeWidth={0.7} style={at(t0 + 2.4 + i * 0.08, 0.9)} />
        ))}
      </g>
      {/* curtain wall */}
      <g stroke={ln} strokeWidth={0.7} fill="none">
        {windows.map((d, i) => (
          <path key={i} d={d} pathLength={1} className="scn-draw" style={at(t0 + 2.7 + i * 0.07, 0.7)} />
        ))}
      </g>
      {/* ribbon window in the cantilever */}
      {L("M66 370 H246 V400 H66 Z M111 370 V400 M156 370 V400 M201 370 V400", 3.2, 1, 0.7)}
      {/* entrance: canopy + doors */}
      {L("M118 612 H232 M118 618 H232", 3.4, 0.8, 1)}
      {L("M138 680 V626 H212 V680 M175 626 V680", 3.6, 0.8, 0.9)}
      {dims && (
        <g>
          {/* horizontal dimension string */}
          {L("M70 690 V722 M320 690 V722", 4.1, 0.5, 0.5, soft)}
          {L("M62 714 H328", 4.3, 0.9, 0.7)}
          {BAYS.map((x, i) => (
            <path key={x} d={`M${x - 4} 718 l8 -8`} pathLength={1} className="scn-draw" stroke={ln} strokeWidth={0.9} style={at(t0 + 4.5 + i * 0.06, 0.25)} />
          ))}
          {/* vertical dimension with floor ticks */}
          {L("M44 680 H62 M44 350 H62", 4.2, 0.5, 0.5, soft)}
          {L("M36 688 V342", 4.4, 0.9, 0.7)}
          {[680, 593, 506, 420, 350].map((y, i) => (
            <path key={y} d={`M32 ${y + 4} l8 -8`} pathLength={1} className="scn-draw" stroke={ln} strokeWidth={0.9} style={at(t0 + 4.6 + i * 0.06, 0.25)} />
          ))}
          {/* level markers */}
          {[680, 593, 506, 420, 350].map((y, i) => (
            <g key={`lv${y}`} className="scn-fade" style={at(t0 + 4.8 + i * 0.08, 0.4)}>
              <path d={`M334 ${y} h22 M340 ${y - 8} l6 8 l6 -8 Z`} stroke={ln} strokeWidth={0.7} fill="none" />
              <path d={`M340 ${y - 8} l6 8 v-8 Z`} fill={ln} />
            </g>
          ))}
          {/* section marker */}
          <g className="scn-fade" style={at(t0 + 5, 0.5)}>
            <circle cx={346} cy={460} r={9} stroke={ln} strokeWidth={0.8} fill="none" />
            <path d="M337 460 H355 M346 451 A9 9 0 0 1 355 460 H346 Z" stroke={ln} strokeWidth={0.6} fill={ln} />
          </g>
        </g>
      )}
    </g>
  );
}

/** The rendered façade that wipes up under the linework. */
function Render({ c, t0, id }: { c: SceneColors; t0: number; id: string }) {
  const paper = c.page;
  const shade = mix(c.page, c.pageDeep, 0.9);
  const glass = `url(#glass${id})`;
  const brass = c.gold;
  const panes: { x: number; y: number; w: number; h: number }[] = [];
  for (let f = 0; f < 3; f++) {
    for (let b = 0; b < 5; b++) {
      if (f === 0 && (b === 2 || b === 1)) continue;
      panes.push({ x: BAYS[b] + 7, y: FLOORS[f + 1] + 9, w: 36, h: FLOORS[f] - FLOORS[f + 1] - 18 });
    }
  }
  const lit = [1, 4, 7, 10];
  return (
    <g>
      <g className="scn-wipe-up" style={at(t0, 1.8)}>
        <rect x={70} y={420} width={250} height={260} fill={paper} />
        <rect x={50} y={350} width={210} height={70} fill={shade} />
        <rect x={260} y={328} width={42} height={92} fill={mix(c.pageDeep, c.ink, 0.18)} />
        {/* shadow under the cantilever */}
        <rect x={70} y={420} width={190} height={10} fill={alpha(c.ink, 0.16)} />
        <rect x={66} y={370} width={180} height={30} fill={glass} />
        {panes.map((p, i) => (
          <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} fill={glass} />
        ))}
        {BAYS.slice(1, -1).map((x) => (
          <rect key={x} x={x - 2} y={420} width={4} height={x === 120 || x === 170 ? 192 : 260} fill={brass} />
        ))}
        <rect x={118} y={612} width={114} height={6} fill={brass} />
        <rect x={138} y={626} width={74} height={54} fill={mix(c.goldSoft, "#FFFFFF", 0.35)} />
        <rect x={18} y={680} width={354} height={14} fill={alpha(c.ink, 0.22)} />
      </g>
      {/* a few windows light up in the idle */}
      {lit.map((k, i) => {
        const p = panes[k];
        return (
          <rect
            key={k}
            x={p.x}
            y={p.y}
            width={p.w}
            height={p.h}
            fill={c.goldSoft}
            opacity={0}
            className="scn-twinkle"
            style={vars({ "--p": `${6 + i * 1.7}s`, "--i": `${t0 + 2.5 + i * 1.3}s`, "--lo": 0 })}
          />
        );
      })}
    </g>
  );
}

/** A faint floor plan above the elevation: walls, door swings and columns. */
function Plan({ c, t0 }: { c: SceneColors; t0: number }) {
  const ln = alpha(c.page, 0.42);
  const P = (d: string, delay: number, dur = 1, w = 0.8) => (
    <path d={d} pathLength={1} className="scn-draw" stroke={ln} strokeWidth={w} fill="none" style={at(t0 + delay, dur)} />
  );
  return (
    <g>
      {P("M70 140 H320 V290 H70 Z", 0, 1.6, 1.4)}
      {P("M70 200 H150 M190 200 H320 M170 140 V200 M250 200 V290 M120 230 V290", 0.8, 1.2)}
      {P("M150 200 A20 20 0 0 1 170 220 M150 200 V220 M250 250 A18 18 0 0 0 232 268 M250 250 H232", 1.4, 0.8, 0.6)}
      {[120, 170, 220, 270].map((x, i) => (
        <rect key={x} x={x - 2.5} y={287.5} width={5} height={5} fill={ln} className="scn-pop" style={at(t0 + 1.8 + i * 0.08, 0.4)} />
      ))}
      {P("M70 120 H320 M70 114 V126 M320 114 V126 M170 116 V124 M250 116 V124", 1.6, 1, 0.6)}
    </g>
  );
}

function TitleBlock({ c, x, y, t0 }: { c: SceneColors; x: number; y: number; t0: number }) {
  const ln = alpha(c.page, 0.7);
  return (
    <g stroke={ln} strokeWidth={0.7} fill="none">
      <path d={`M${x} ${y} h130 v56 h-130 Z M${x} ${y + 20} h130 M${x + 80} ${y} v56 M${x + 80} ${y + 38} h50`} pathLength={1} className="scn-draw" style={at(t0, 1.4)} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${x + 8} ${y + 28 + i * 9} h${50 - i * 12}`} stroke={alpha(c.page, 0.4)} strokeWidth={2} pathLength={1} className="scn-draw" style={at(t0 + 0.8 + i * 0.15, 0.5)} />
      ))}
      <rect x={x + 8} y={y + 7} width={36} height={6} fill={alpha(c.gold, 0.9)} stroke="none" className="scn-fade" style={at(t0 + 1.2, 0.6)} />
    </g>
  );
}

function NorthArrow({ c, x, y, r, t0 }: { c: SceneColors; x: number; y: number; r: number; t0: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} stroke={c.page} strokeWidth={0.8} fill="none" pathLength={1} className="scn-draw" style={at(t0, 1)} />
      <path d={`M${x} ${y - r - 6} L${x + r * 0.35} ${y + r * 0.5} L${x} ${y + r * 0.2} L${x - r * 0.35} ${y + r * 0.5} Z`} fill={c.page} className="scn-pop" style={at(t0 + 0.7, 0.6)} />
    </g>
  );
}

export default function Blueprint({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const { w, h } = frame(slot);
  const id = useId().replace(/:/g, "");
  const ev = slot === "event";
  const hero = slot === "hero";

  const sheet = c.blush;
  const sheetDeep = c.blushDeep;
  const bg = `radial-gradient(ellipse 120% 80% at 50% 40%, ${mix(sheet, c.page, 0.08)} 0%, ${sheet} 55%, ${sheetDeep} 100%)`;

  // local building box: x 18..372, y 320..725
  const place = ev
    ? `translate(${[200, 140, 260, 200][eventIndex % 4]} 128) scale(0.5) translate(-195 -520)`
    : hero
      ? "translate(195 700) scale(0.62) translate(-195 -520)"
      : "translate(0 0)";
  const tLines = ev ? 0.3 : 0.4;
  const tFill = ev ? 4.4 : 5.8;

  return (
    <SceneRoot kind="bp" slot={slot} playing={playing} reducedMotion={reducedMotion} background={bg}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id={`minor${id}`} width={10} height={10} patternUnits="userSpaceOnUse">
            <path d="M10 0 H0 V10" fill="none" stroke={alpha(c.page, 0.07)} strokeWidth={0.5} />
          </pattern>
          <pattern id={`major${id}`} width={50} height={50} patternUnits="userSpaceOnUse">
            <rect width={50} height={50} fill={`url(#minor${id})`} />
            <path d="M50 0 H0 V50" fill="none" stroke={alpha(c.page, 0.16)} strokeWidth={0.7} />
          </pattern>
          <linearGradient id={`glass${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={mix(c.blushSoft, "#FFFFFF", 0.35)} />
            <stop offset="0.45" stopColor={mix(c.blushSoft, c.blush, 0.35)} />
            <stop offset="1" stopColor={mix(c.blush, c.blushSoft, 0.3)} />
          </linearGradient>
          <linearGradient id={`scan${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.page} stopOpacity={0} />
            <stop offset="1" stopColor={c.page} stopOpacity={0.18} />
          </linearGradient>
        </defs>
        <rect width={w} height={h} fill={`url(#major${id})`} className="scn-fade" style={at(0, 0.8)} />
        {/* sheet border */}
        <rect x={10} y={10} width={w - 20} height={h - 20} fill="none" stroke={alpha(c.page, 0.45)} strokeWidth={0.8} pathLength={1} className="scn-draw" style={at(0.1, 1.6)} />

        <g opacity={hero ? 0.55 : 1}>
          <g transform={place}>
            <Render c={c} t0={tFill} id={id} />
            <g className="scn-lines-settle" style={vars({ "--d": `${tFill + 1.2}s`, "--lo": 0.5 })}>
              <Lines c={c} t0={tLines} dims={!hero} />
            </g>
          </g>
        </g>

        {!ev && !hero && (
          <>
            <NorthArrow c={c} x={338} y={70} r={14} t0={1} />
            <Plan c={c} t0={0.9} />
            <TitleBlock c={c} x={232} y={760} t0={4.8} />
          </>
        )}
        {ev && <NorthArrow c={c} x={eventIndex % 2 ? 40 : 360} y={40} r={10} t0={0.6} />}

        {/* idle scan line */}
        <rect
          x={0}
          y={-40}
          width={w}
          height={40}
          fill={`url(#scan${id})`}
          className="scn-scan"
          style={vars({ "--dy": `${h + 40}px`, "--p": ev ? "6s" : "9s", "--i": `${tFill + 2}s` })}
        />
      </svg>
    </SceneRoot>
  );
}

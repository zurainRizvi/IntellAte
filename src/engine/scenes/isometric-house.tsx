"use client";

import { useId, type ReactNode } from "react";
import { alpha, at, frame, mix, poly, SceneRoot, sceneColors, type Pt, type SceneColors } from "./shared";
import type { SceneProps } from "./types";

/*
 * Northbeam Handover — an isometric house assembles block by block on its
 * plot: foundation, ground-floor walls, upper storey, a safety-orange gable
 * roof, windows, the door, a paved path and a tree. It ends with the porch
 * light coming on and a warm glow spilling from the open door.
 */

const K = 17; // px per unit
const C30 = Math.cos(Math.PI / 6);

function iso(x: number, y: number, z: number): Pt {
  return [(x - y) * C30 * K, (x + y) * 0.5 * K - z * K];
}

type Shades = { top: string; left: string; right: string };

/** Visible faces of a box: top, the +y face ("left"), the +x face ("right"). */
function Box({ x, y, z, w, d, h, s, line }: { x: number; y: number; z: number; w: number; d: number; h: number; s: Shades; line: string }) {
  const top = [iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)];
  const left = [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)];
  const right = [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)];
  return (
    <g stroke={line} strokeWidth={0.6} strokeLinejoin="round">
      <polygon points={poly(left)} fill={s.left} />
      <polygon points={poly(right)} fill={s.right} />
      <polygon points={poly(top)} fill={s.top} />
    </g>
  );
}

/** A quad on the +y face (plane y) or the +x face (plane x). */
function faceY(y: number, x0: number, x1: number, z0: number, z1: number) {
  return poly([iso(x0, y, z0), iso(x1, y, z0), iso(x1, y, z1), iso(x0, y, z1)]);
}
function faceX(x: number, y0: number, y1: number, z0: number, z1: number) {
  return poly([iso(x, y0, z0), iso(x, y1, z0), iso(x, y1, z1), iso(x, y0, z1)]);
}

function Piece({ d, children, dy = 70, t = 0.9 }: { d: number; children: ReactNode; dy?: number; t?: number }) {
  return (
    <g className="scn-drop" style={at(d, t, { "--dy": `${dy}px` })}>
      {children}
    </g>
  );
}

function Window({ points, c, d, lit = false }: { points: string; c: SceneColors; d: number; lit?: boolean }) {
  return (
    <g className="scn-fade" style={at(d, 0.5)}>
      <polygon points={points} fill={lit ? mix(c.goldSoft, "#FFFFFF", 0.25) : mix(c.blushDeep, c.ink, 0.25)} stroke={c.page} strokeWidth={1.4} strokeLinejoin="round" />
    </g>
  );
}

function House({ c, t0, id }: { c: SceneColors; t0: number; id: string }) {
  const concrete: Shades = { top: mix(c.page, "#FFFFFF", 0.35), left: c.pageDeep, right: mix(c.pageDeep, c.ink, 0.16) };
  const upper: Shades = { top: mix(c.page, "#FFFFFF", 0.5), left: mix(c.page, c.pageDeep, 0.5), right: mix(c.pageDeep, c.ink, 0.1) };
  const slab: Shades = { top: c.blushSoft, left: c.blush, right: c.blushDeep };
  const trunk: Shades = { top: mix(c.blushDeep, c.page, 0.2), left: c.blushDeep, right: mix(c.blushDeep, c.ink, 0.4) };
  const leaf: Shades = { top: mix(c.goldSoft, "#FFFFFF", 0.25), left: mix(c.goldSoft, c.gold, 0.4), right: mix(c.gold, c.ink, 0.15) };
  const line = alpha(c.ink, 0.25);
  const roofHi = mix(c.gold, c.page, 0.22);
  const roofLo = mix(c.gold, c.ink, 0.22);

  // roof prism over the upper storey: ridge along y at x=3.25
  const R = { x0: 0.1, x1: 6.4, y0: 0.1, y1: 7.9, z: 6.2, ridge: 3.25, h: 2.3 };
  const westSlope = poly([iso(R.x0, R.y0, R.z), iso(R.ridge, R.y0, R.z + R.h), iso(R.ridge, R.y1, R.z + R.h), iso(R.x0, R.y1, R.z)]);
  const eastSlope = poly([iso(R.ridge, R.y0, R.z + R.h), iso(R.x1, R.y0, R.z), iso(R.x1, R.y1, R.z), iso(R.ridge, R.y1, R.z + R.h)]);
  const gable = poly([iso(0.5, 7.5, R.z), iso(6, 7.5, R.z), iso(R.ridge, 7.5, R.z + R.h * 0.9)]);
  const eave = poly([iso(R.x0, R.y1, R.z), iso(R.x1, R.y1, R.z), iso(R.ridge, R.y1, R.z + R.h)]);

  const tDoor = t0 + 4;
  const [dx, dy] = iso(9.5, 4.1, 1.3);

  return (
    <g>
      <defs>
        <radialGradient id={`glow${id}`}>
          <stop offset="0" stopColor={mix(c.goldSoft, "#FFFFFF", 0.5)} stopOpacity={0.95} />
          <stop offset="0.35" stopColor={c.goldSoft} stopOpacity={0.5} />
          <stop offset="1" stopColor={c.goldSoft} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* plot */}
      <g className="scn-fade" style={at(t0 - 0.3, 0.8)}>
        <polygon points={poly([iso(-2, -2, 0), iso(15, -2, 0), iso(15, 10.5, 0), iso(-2, 10.5, 0)])} fill={mix(c.page, c.pageDeep, 0.55)} />
        <polygon points={poly([iso(-2, 10.5, 0), iso(15, 10.5, 0), iso(15, 10.5, -0.5), iso(-2, 10.5, -0.5)])} fill={mix(c.pageDeep, c.ink, 0.12)} />
        <polygon points={poly([iso(15, -2, 0), iso(15, 10.5, 0), iso(15, 10.5, -0.5), iso(15, -2, -0.5)])} fill={mix(c.pageDeep, c.ink, 0.22)} />
      </g>

      {/* foundation */}
      <Piece d={t0} dy={40}>
        <Box x={0} y={0} z={0} w={10} d={8} h={0.6} s={slab} line={line} />
      </Piece>

      {/* ground floor, two blocks */}
      <Piece d={t0 + 0.5}>
        <Box x={0.5} y={0.5} z={0.6} w={5.5} d={7} h={3} s={concrete} line={line} />
        <Window points={faceY(7.5, 1.3, 2.8, 1.4, 3)} c={c} d={t0 + 2.9} />
        <Window points={faceY(7.5, 3.6, 5.2, 1.4, 3)} c={c} d={t0 + 3} lit />
      </Piece>
      <Piece d={t0 + 0.8}>
        <Box x={6} y={0.5} z={0.6} w={3.5} d={7} h={3} s={concrete} line={line} />
        <Window points={faceY(7.5, 6.6, 8.9, 1.4, 3)} c={c} d={t0 + 3.1} />
        <Window points={faceX(9.5, 1.2, 2.6, 1.4, 3)} c={c} d={t0 + 3.2} />
        <Window points={faceX(9.5, 5.6, 7, 1.4, 3)} c={c} d={t0 + 3.3} lit />
        {/* door */}
        <polygon points={faceX(9.5, 3.4, 4.8, 0.6, 2.9)} fill={mix(c.ink, c.blushDeep, 0.3)} className="scn-fade" style={at(t0 + 3.5, 0.4)} />
        <polygon points={faceX(9.5, 3.4, 4.8, 0.6, 2.9)} fill={mix(c.goldSoft, "#FFFFFF", 0.35)} className="scn-fade" style={at(tDoor + 1.2, 1.2)} />
        <polygon points={faceX(9.52, 3.25, 4.95, 2.9, 3.1)} fill={c.gold} className="scn-fade" style={at(t0 + 3.5, 0.4)} />
        {/* parapet on the terrace */}
        <polygon points={faceY(7.5, 6, 9.5, 3.6, 4)} fill={c.gold} opacity={0.9} className="scn-fade" style={at(t0 + 2.6, 0.5)} />
        <polygon points={faceX(9.5, 0.5, 7.5, 3.6, 4)} fill={roofLo} opacity={0.9} className="scn-fade" style={at(t0 + 2.6, 0.5)} />
      </Piece>

      {/* upper storey */}
      <Piece d={t0 + 1.3}>
        <Box x={0.5} y={0.5} z={3.6} w={5.5} d={7} h={2.6} s={upper} line={line} />
        <Window points={faceY(7.5, 2.1, 4.4, 4.3, 5.6)} c={c} d={t0 + 3.4} />
        <Window points={faceX(6, 2, 3.6, 4.3, 5.6)} c={c} d={t0 + 3.5} />
        <Window points={faceX(6, 4.6, 6.2, 4.3, 5.6)} c={c} d={t0 + 3.6} lit />
      </Piece>

      {/* roof */}
      <Piece d={t0 + 1.9} dy={90}>
        <polygon points={westSlope} fill={roofHi} stroke={line} strokeWidth={0.6} />
        <polygon points={eastSlope} fill={roofLo} stroke={line} strokeWidth={0.6} />
      </Piece>
      <Piece d={t0 + 2.2} dy={90}>
        <polygon points={gable} fill={mix(c.page, c.pageDeep, 0.3)} />
        <polygon points={eave} fill="none" stroke={c.gold} strokeWidth={2.2} strokeLinejoin="round" />
        <circle cx={iso(R.ridge, 7.5, R.z + 1)[0]} cy={iso(R.ridge, 7.5, R.z + 1)[1]} r={5} fill={mix(c.blushDeep, c.ink, 0.25)} stroke={c.page} strokeWidth={1.2} />
      </Piece>

      {/* paved path to the door */}
      {[0, 1, 2, 3].map((i) => (
        <Piece key={i} d={t0 + 3.7 + i * 0.12} dy={24} t={0.6}>
          <polygon points={poly([iso(10.3 + i * 1.15, 3.5, 0.02), iso(11.1 + i * 1.15, 3.5, 0.02), iso(11.1 + i * 1.15, 4.7, 0.02), iso(10.3 + i * 1.15, 4.7, 0.02)])} fill={mix(c.blushSoft, "#FFFFFF", 0.3)} stroke={line} strokeWidth={0.5} />
        </Piece>
      ))}

      {/* tree */}
      <g className="scn-grow" style={at(t0 + 4.1, 0.9)}>
        <Box x={12.4} y={0.4} z={0} w={0.4} d={0.4} h={3} s={trunk} line={line} />
      </g>
      <g className="scn-pop" style={at(t0 + 4.5, 0.8)}>
        {(() => {
          const [cx, cy] = iso(12.6, 0.6, 4.6);
          return (
            <g>
              <circle cx={cx + K * 0.9} cy={cy + K * 0.7} r={K * 1.3} fill={leaf.right} />
              <circle cx={cx} cy={cy} r={K * 2.1} fill={leaf.right} />
              <circle cx={cx - K * 0.3} cy={cy - K * 0.3} r={K * 1.75} fill={leaf.left} />
              <circle cx={cx - K * 1.2} cy={cy + K * 0.8} r={K * 1.1} fill={leaf.left} />
              <circle cx={cx - K * 0.8} cy={cy - K * 0.9} r={K * 0.85} fill={leaf.top} />
            </g>
          );
        })()}
      </g>

      {/* porch light + glow from the door */}
      <circle cx={iso(9.5, 5.3, 3.3)[0]} cy={iso(9.5, 5.3, 3.3)[1]} r={2.4} fill={c.gold} className="scn-pop" style={at(tDoor + 0.6, 0.4)} />
      <ellipse cx={dx + 26} cy={dy + 26} rx={70} ry={40} fill={`url(#glow${id})`} className="scn-glow" style={at(tDoor + 1.1, 1.4)} />
      <circle cx={iso(9.5, 5.3, 3.3)[0]} cy={iso(9.5, 5.3, 3.3)[1]} r={16} fill={`url(#glow${id})`} className="scn-glow" style={at(tDoor + 0.7, 1)} />
    </g>
  );
}

export default function IsometricHouse({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const { w, h } = frame(slot);
  const id = useId().replace(/:/g, "");
  const ev = slot === "event";
  const hero = slot === "hero";

  // iso bounds of the scene ≈ x −184…250, y −115…217 at K=17 → centre ≈ (33, 51)
  const place = ev
    ? `translate(${[200, 175, 225, 200][eventIndex % 4]} 128) scale(0.56) translate(-33 -51)`
    : hero
      ? "translate(230 730) scale(0.56) translate(-33 -51)"
      : "translate(195 470) scale(0.86) translate(-33 -51)";

  const grid = alpha(c.ink, 0.045);
  const bg = [
    `repeating-linear-gradient(30deg, transparent 0 27px, ${grid} 27px 28px)`,
    `repeating-linear-gradient(150deg, transparent 0 27px, ${grid} 27px 28px)`,
    `radial-gradient(ellipse 90% 70% at 50% 45%, ${mix(c.page, "#FFFFFF", 0.4)} 0%, ${c.page} 50%, ${c.pageDeep} 100%)`,
  ].join(", ");

  return (
    <SceneRoot kind="iso" slot={slot} playing={playing} reducedMotion={reducedMotion} background={bg}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
        <g transform={place} opacity={hero ? 0.6 : 1}>
          <House c={c} t0={ev ? 0.4 : 0.6} id={id} />
        </g>
      </svg>
    </SceneRoot>
  );
}

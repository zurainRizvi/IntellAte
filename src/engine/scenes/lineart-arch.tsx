"use client";

import { useMemo } from "react";
import { at, frame, mix, SceneRoot, sceneColors, seeded, smoothPath, vars, type Pt } from "./shared";
import type { SceneProps } from "./types";

/*
 * Mehr — gold-ink line art on pearl. A pointed Mughal arch strokes itself
 * (both halves rising to meet at the apex), the cusped intrados and a jaali
 * screen follow, then a calligraphic rinceau border writes itself with a
 * slanted-nib stroke. Idle: a hanging lamp sways and gold motes drift.
 */

type Arch = { cx: number; base: number; spring: number; apex: number; hw: number };

const r1 = (n: number) => Math.round(n * 10) / 10;

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

/** Control points for the left half of a pointed arch (spring → apex). */
function leftCurve(a: Arch): [Pt, Pt, Pt, Pt] {
  const h = a.spring - a.apex;
  return [
    [a.cx - a.hw, a.spring],
    [a.cx - a.hw, a.spring - h * 0.55],
    [a.cx - a.hw * 0.42, a.apex + h * 0.3],
    [a.cx, a.apex],
  ];
}

/** Half arch from the base up the jamb and over to the apex. side -1 = left, 1 = right. */
function halfArch(a: Arch, side: -1 | 1): string {
  const [p0, p1, p2, p3] = leftCurve(a);
  const s = side === -1 ? (p: Pt) => p : (p: Pt): Pt => [a.cx * 2 - p[0], p[1]];
  const q0 = s(p0);
  const q1 = s(p1);
  const q2 = s(p2);
  const q3 = s(p3);
  return `M${r1(q0[0])} ${a.base} L${r1(q0[0])} ${r1(q0[1])} C${r1(q1[0])} ${r1(q1[1])} ${r1(q2[0])} ${r1(q2[1])} ${r1(q3[0])} ${r1(q3[1])}`;
}

/** Points along the full arch curve (left spring → apex → right spring). */
function archPoints(a: Arch, n: number): Pt[] {
  const [p0, p1, p2, p3] = leftCurve(a);
  const pts: Pt[] = [];
  const half = Math.floor(n / 2);
  for (let i = 0; i <= half; i++) pts.push(cubic(p0, p1, p2, p3, i / half));
  for (let i = half - 1; i >= 0; i--) {
    const p = cubic(p0, p1, p2, p3, i / half);
    pts.push([a.cx * 2 - p[0], p[1]]);
  }
  return pts;
}

/** Cusped (multifoil) half intrados: jamb, then lobes up to the apex. */
function cuspedHalf(a: Arch, lobes: number, side: -1 | 1): string {
  const pts = archPoints(a, lobes * 2);
  const half = pts.slice(0, lobes + 1);
  const seq = side === -1 ? half : half.map(([x, y]) => [a.cx * 2 - x, y] as Pt);
  let d = `M${r1(seq[0][0])} ${a.base} L${r1(seq[0][0])} ${r1(seq[0][1])}`;
  for (let i = 1; i < seq.length; i++) {
    const [x0, y0] = seq[i - 1];
    const [x1, y1] = seq[i];
    const r = Math.hypot(x1 - x0, y1 - y0) * 0.56;
    d += ` A${r1(r)} ${r1(r)} 0 0 ${side === -1 ? 1 : 0} ${r1(x1)} ${r1(y1)}`;
  }
  return d;
}

/** Whether (x,y) is inside the arch opening. */
function insideArch(a: Arch, pts: Pt[], x: number, y: number) {
  if (y > a.base || Math.abs(x - a.cx) > a.hw) return false;
  if (y >= a.spring) return true;
  // walk the left half to find the half-width at height y
  for (let i = 1; i <= 20; i++) {
    const [xa, ya] = pts[i - 1];
    const [xb, yb] = pts[i];
    if (y <= ya && y >= yb) {
      const t = (y - ya) / (yb - ya || 1);
      const hw = a.cx - (xa + (xb - xa) * t);
      return Math.abs(x - a.cx) <= hw;
    }
  }
  return false;
}

/** ±45° lattice segments clipped (by sampling) to the arch between y0 and base. */
function jaali(a: Arch, y0: number, step: number): string[] {
  const out: string[] = [];
  const x0 = a.cx - a.hw;
  const x1 = a.cx + a.hw;
  const span = x1 - x0 + (a.base - y0);
  const curve = archPoints(a, 40);
  for (const dir of [1, -1]) {
    for (let k = -span; k <= span; k += step) {
      // line: y = y0 + dir*(x - (a.cx + k))
      const pts: Pt[] = [];
      for (let x = x0; x <= x1; x += 2) {
        const y = y0 + dir * (x - (a.cx + k));
        if (y >= y0 && y <= a.base && insideArch(a, curve, x, y)) pts.push([x, y]);
      }
      if (pts.length > 3) {
        out.push(`M${r1(pts[0][0])} ${r1(pts[0][1])} L${r1(pts[pts.length - 1][0])} ${r1(pts[pts.length - 1][1])}`);
      }
    }
  }
  return out;
}

/** A rinceau: a sine stem with spiral curls and almond leaves. */
function vine(x0: number, x1: number, y: number, amp: number, wave: number, seed: number) {
  const rnd = seeded(seed);
  const dir = Math.sign(x1 - x0) || 1;
  const len = Math.abs(x1 - x0);
  const stem: Pt[] = [];
  for (let s = 0; s <= len; s += 4) stem.push([x0 + dir * s, y + Math.sin((s / wave) * Math.PI * 2) * amp]);
  const curls: string[] = [];
  const leaves: string[] = [];
  for (let s = wave * 0.25, i = 0; s < len - wave * 0.2; s += wave / 2, i++) {
    const up = i % 2 === 0 ? 1 : -1;
    const cx = x0 + dir * s;
    const cy = y + up * amp;
    // spiral curl springing tangentially from the crest and winding inward
    const pts: Pt[] = [];
    const R = amp * 1.25 + rnd() * 0.8;
    const ox = cx;
    const oy = cy + up * R;
    const th0 = Math.atan2(cy - oy, cx - ox);
    const sign = dir * up;
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      const th = th0 + sign * t * Math.PI * 2 * 1.15;
      const r = R * (1 - t * 0.72);
      pts.push([ox + Math.cos(th) * r, oy + Math.sin(th) * r]);
    }
    curls.push(smoothPath(pts));
    // almond leaf in the trough between curls
    const lx = cx + dir * wave * 0.25;
    const ly = y;
    const l = 5.5;
    const tilt = up * 0.9;
    const tx = Math.cos(tilt) * l * dir;
    const ty = Math.sin(tilt) * l;
    leaves.push(
      `M${r1(lx)} ${r1(ly)} Q${r1(lx + tx * 0.5 - ty * 0.45)} ${r1(ly + ty * 0.5 + tx * 0.45)} ${r1(lx + tx)} ${r1(ly + ty)} Q${r1(lx + tx * 0.5 + ty * 0.45)} ${r1(ly + ty * 0.5 - tx * 0.45)} ${r1(lx)} ${r1(ly)}`,
    );
  }
  return { stem: smoothPath(stem), curls, leaves };
}

/** Slanted-nib calligraphic stroke: the same path drawn at three nib offsets. */
function Nib({ d, color, w, delay, dur }: { d: string; color: string; w: number; delay: number; dur: number }) {
  return (
    <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      {[0, 0.55, 1.1].map((o, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          className="scn-draw"
          strokeWidth={i === 1 ? w : w * 0.7}
          transform={`translate(${o} ${-o})`}
          style={at(delay, dur)}
        />
      ))}
    </g>
  );
}

function Rosette({ x, y, r, color, delay }: { x: number; y: number; r: number; color: string; delay: number }) {
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const ex = x + Math.cos(a) * r;
    const ey = y + Math.sin(a) * r;
    const nx = Math.cos(a + Math.PI / 2) * r * 0.32;
    const ny = Math.sin(a + Math.PI / 2) * r * 0.32;
    const mx = x + Math.cos(a) * r * 0.55;
    const my = y + Math.sin(a) * r * 0.55;
    return `M${r1(x)} ${r1(y)} Q${r1(mx + nx)} ${r1(my + ny)} ${r1(ex)} ${r1(ey)} Q${r1(mx - nx)} ${r1(my - ny)} ${r1(x)} ${r1(y)}`;
  });
  return (
    <g fill="none" stroke={color} strokeWidth={0.8}>
      {petals.map((d, i) => (
        <path key={i} d={d} pathLength={1} className="scn-draw" style={at(delay + i * 0.06, 0.9)} />
      ))}
      <circle cx={x} cy={y} r={r * 1.18} pathLength={1} className="scn-draw" style={at(delay + 0.2, 1.2)} strokeWidth={0.6} />
      <circle cx={x} cy={y} r={1.6} fill={color} stroke="none" className="scn-pop" style={at(delay + 0.8, 0.5)} />
    </g>
  );
}

function ArchSet({
  a,
  line,
  hair,
  t0,
  speed,
  lobes,
  beads,
}: {
  a: Arch;
  line: string;
  hair: string;
  t0: number;
  speed: number;
  lobes: number;
  beads: boolean;
}) {
  const outer: Arch = { ...a, hw: a.hw + 11, apex: a.apex - 15 };
  const inner: Arch = { ...a, hw: a.hw - 13, apex: a.apex + 20, spring: a.spring + 6 };
  const beadPts = useMemo(() => {
    const mid: Arch = { ...a, hw: a.hw + 5.5, apex: a.apex - 7.5 };
    return archPoints(mid, 34).slice(1, -1);
  }, [a]);
  const s = speed;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {([-1, 1] as const).map((side) => (
        <g key={side}>
          <path d={halfArch(outer, side)} pathLength={1} className="scn-draw" stroke={hair} strokeWidth={0.7} style={at(t0, 2.4 * s)} />
          <path d={halfArch(a, side)} pathLength={1} className="scn-draw" stroke={line} strokeWidth={1.3} style={at(t0 + 0.2 * s, 2.4 * s)} />
          <path
            d={cuspedHalf(inner, lobes, side)}
            pathLength={1}
            className="scn-draw"
            stroke={line}
            strokeWidth={0.9}
            style={at(t0 + 1.4 * s, 2.2 * s)}
          />
        </g>
      ))}
      {beads &&
        beadPts.map(([x, y], i) => (
          <circle
            key={i}
            cx={r1(x)}
            cy={r1(y)}
            r={1.15}
            fill={line}
            stroke="none"
            className="scn-pop"
            style={at(t0 + 2.4 * s + Math.abs(i - beadPts.length / 2) * 0.03, 0.5)}
          />
        ))}
    </g>
  );
}

export default function LineartArch({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const { w, h } = frame(slot);
  const line = c.gold;
  const hair = mix(c.gold, c.page, 0.38);
  const faint = mix(c.gold, c.page, 0.62);

  const g = useMemo(() => {
    if (slot === "event") {
      const n = eventIndex % 2 === 0 ? 3 : 5;
      const margin = 34;
      const bay = (w - margin * 2) / n;
      const arches: Arch[] = Array.from({ length: n }, (_, i) => ({
        cx: margin + bay * (i + 0.5),
        base: 226,
        spring: n === 3 ? 128 : 140,
        apex: n === 3 ? 66 : 84,
        hw: bay * 0.36,
      }));
      const centre = arches[Math.floor(n / 2)];
      return {
        arches,
        lattice: jaali({ ...centre, hw: centre.hw - 13, spring: centre.spring + 6, apex: centre.apex + 20 }, 170, 10),
        vines: [vine(200, 34, 25, 3, 30, 3), vine(200, 366, 25, 3, 30, 4)],
        bottomVines: [] as ReturnType<typeof vine>[],
      };
    }
    const hero = slot === "hero";
    const a: Arch = hero
      ? { cx: 195, base: 800, spring: 330, apex: 120, hw: 150 }
      : { cx: 195, base: 748, spring: 372, apex: 168, hw: 112 };
    const inner: Arch = { ...a, hw: a.hw - 13, apex: a.apex + 20, spring: a.spring + 6 };
    return {
      arches: [a],
      lattice: hero ? jaali(inner, 690, 20) : jaali(inner, 540, 17),
      vines: [vine(195, 40, 50, 6, 44, 11), vine(195, 350, 50, 6, 44, 12)],
      bottomVines: hero ? [] : [vine(195, 40, 800, 6, 44, 13), vine(195, 350, 800, 6, 44, 14)],
    };
  }, [slot, eventIndex, w]);

  const motes = useMemo(() => {
    const rnd = seeded(7 + eventIndex);
    return Array.from({ length: slot === "event" ? 5 : 9 }, () => ({
      x: slot === "event" ? 60 + rnd() * 280 : 120 + rnd() * 150,
      y: slot === "event" ? 150 + rnd() * 70 : 420 + rnd() * 260,
      r: 0.8 + rnd() * 1.1,
      p: 10 + rnd() * 8,
      i: 7 + rnd() * 9,
      fx: (rnd() - 0.5) * 24,
    }));
  }, [slot, eventIndex]);

  const opening = slot === "opening";
  const hero = slot === "hero";
  const ev = slot === "event";
  const a0 = g.arches[0];
  const fi = ev ? 10 : 16;

  return (
    <SceneRoot
      kind="lineart"
      slot={slot}
      playing={playing}
      reducedMotion={reducedMotion}
      background={`radial-gradient(ellipse 90% 70% at 50% 30%, ${mix(c.page, "#FFFFFF", 0.5)} 0%, ${c.page} 55%, ${c.pageDeep} 100%)`}
    >
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice">
        <g opacity={hero ? 0.62 : 1}>
          {/* double-rule frame */}
          <g fill="none" strokeLinecap="square">
            <rect x={fi} y={fi} width={w - fi * 2} height={h - fi * 2} pathLength={1} className="scn-draw" stroke={hair} strokeWidth={0.6} style={at(0, 1.8)} />
            <rect
              x={fi + 6}
              y={fi + 6}
              width={w - fi * 2 - 12}
              height={h - fi * 2 - 12}
              pathLength={1}
              className="scn-draw"
              stroke={line}
              strokeWidth={0.9}
              style={at(0.25, 1.9)}
            />
          </g>
          {/* corner knots */}
          {[
            [fi + 6, fi + 6],
            [w - fi - 6, fi + 6],
            [fi + 6, h - fi - 6],
            [w - fi - 6, h - fi - 6],
          ].map(([x, y], i) => (
            <g key={i}>
              <polygon
                points={`${x},${y - 4.4} ${x + 4.4},${y} ${x},${y + 4.4} ${x - 4.4},${y}`}
                fill={c.page}
                stroke={line}
                strokeWidth={0.8}
                className="scn-pop"
                style={at(1.6 + i * 0.08, 0.6)}
              />
              <circle cx={x} cy={y} r={1} fill={line} className="scn-pop" style={at(1.9 + i * 0.08, 0.4)} />
            </g>
          ))}

          {/* alfiz: the rectangular frame around the arch, with spandrel rosettes */}
          {opening && (
            <g>
              <path
                d={`M${a0.cx - a0.hw - 26} ${a0.base} V${a0.apex - 52} H${a0.cx + a0.hw + 26} V${a0.base}`}
                pathLength={1}
                fill="none"
                stroke={hair}
                strokeWidth={0.7}
                className="scn-draw"
                style={at(0.9, 2.6)}
              />
              <Rosette x={a0.cx - a0.hw + 6} y={a0.apex + 18} r={11} color={line} delay={4.4} />
              <Rosette x={a0.cx + a0.hw - 6} y={a0.apex + 18} r={11} color={line} delay={4.6} />
            </g>
          )}

          {/* the arch(es) */}
          {g.arches.map((a, i) => (
            <ArchSet
              key={i}
              a={a}
              line={line}
              hair={hair}
              t0={ev ? 0.5 + Math.abs(i - (g.arches.length - 1) / 2) * 0.35 : 0.7}
              speed={ev ? 0.75 : 1}
              lobes={ev ? 5 : hero ? 9 : 7}
              beads={!hero}
            />
          ))}

          {/* plinth */}
          {!hero && (
            <g fill="none" stroke={line} strokeLinecap="round">
              <path
                d={ev ? `M${fi + 12} 226 H${w - fi - 12}` : `M${a0.cx - a0.hw - 40} ${a0.base} H${a0.cx + a0.hw + 40}`}
                pathLength={1}
                className="scn-draw"
                strokeWidth={1}
                style={at(0.4, 1.6)}
              />
              {opening && (
                <path
                  d={`M${a0.cx - a0.hw - 52} ${a0.base + 12} H${a0.cx + a0.hw + 52}`}
                  pathLength={1}
                  className="scn-draw"
                  stroke={hair}
                  strokeWidth={0.7}
                  style={at(0.6, 1.6)}
                />
              )}
            </g>
          )}

          {/* jaali screen, with a transom above it */}
          <g fill="none" stroke={faint} strokeWidth={0.6} strokeLinecap="round">
            {g.lattice.map((d, i) => (
              <path key={i} d={d} pathLength={1} className="scn-draw" style={at((ev ? 2.4 : 3.3) + (i % 24) * 0.05, 1.1)} />
            ))}
          </g>
          {opening && (
            <path
              d={`M${a0.cx - a0.hw + 13} 540 H${a0.cx + a0.hw - 13}`}
              stroke={line}
              strokeWidth={0.9}
              pathLength={1}
              className="scn-draw"
              style={at(3.1, 1)}
            />
          )}

          {/* finial */}
          {!ev && (
            <g fill="none" stroke={line} strokeWidth={0.9} strokeLinecap="round">
              <path d={`M${a0.cx} ${a0.apex - 15} V${a0.apex - 34}`} pathLength={1} className="scn-draw" style={at(3.2, 0.6)} />
              <path
                d={`M${a0.cx} ${a0.apex - 34} C${a0.cx - 7} ${a0.apex - 40} ${a0.cx - 3} ${a0.apex - 50} ${a0.cx} ${a0.apex - 56} C${a0.cx + 3} ${a0.apex - 50} ${a0.cx + 7} ${a0.apex - 40} ${a0.cx} ${a0.apex - 34}`}
                pathLength={1}
                className="scn-draw"
                style={at(3.6, 0.9)}
              />
              <circle cx={a0.cx} cy={a0.apex - 60} r={1.6} fill={line} stroke="none" className="scn-pop" style={at(4.3, 0.5)} />
            </g>
          )}

          {/* calligraphic rinceau border */}
          {[...g.vines, ...g.bottomVines].map((v, i) => {
            const d0 = ev ? 3.0 : 4.2;
            const s = ev ? 0.8 : 1;
            return (
              <g key={i}>
                <Nib d={v.stem} color={line} w={ev ? 0.75 : 1} delay={d0} dur={2.6 * s} />
                {v.curls.map((d, k) => (
                  <Nib key={k} d={d} color={line} w={ev ? 0.6 : 0.85} delay={d0 + 0.3 + k * (2.2 / Math.max(1, v.curls.length)) * s} dur={0.8} />
                ))}
                {v.leaves.map((d, k) => (
                  <path
                    key={`l${k}`}
                    d={d}
                    fill={mix(c.gold, c.page, 0.55)}
                    stroke={line}
                    strokeWidth={0.5}
                    className="scn-fade"
                    style={at(d0 + 0.6 + k * (2.2 / Math.max(1, v.leaves.length)) * s, 0.6)}
                  />
                ))}
              </g>
            );
          })}

          {/* hanging lamp from the apex */}
          {opening && (
            <g className="scn-fade" style={at(5.8, 1)}>
              <g
                className="scn-sway"
                style={vars({
                  "--p": "4.2s",
                  "--a": "2.4deg",
                  "--i": "6.8s",
                  transformBox: "view-box",
                  transformOrigin: `${a0.cx}px ${a0.apex + 22}px`,
                })}
              >
                <path d={`M${a0.cx} ${a0.apex + 22} V${a0.apex + 118}`} stroke={hair} strokeWidth={0.6} pathLength={1} className="scn-draw" style={at(5.8, 0.9)} />
                <g fill="none" stroke={line} strokeWidth={0.9} strokeLinejoin="round">
                  <path
                    d={`M${a0.cx - 3} ${a0.apex + 118} H${a0.cx + 3} L${a0.cx + 11} ${a0.apex + 130} L${a0.cx + 8} ${a0.apex + 150} L${a0.cx} ${a0.apex + 160} L${a0.cx - 8} ${a0.apex + 150} L${a0.cx - 11} ${a0.apex + 130} Z`}
                    pathLength={1}
                    className="scn-draw"
                    style={at(6.4, 1)}
                  />
                  <path d={`M${a0.cx - 11} ${a0.apex + 130} H${a0.cx + 11} M${a0.cx} ${a0.apex + 118} V${a0.apex + 160}`} stroke={hair} strokeWidth={0.6} />
                  <circle cx={a0.cx} cy={a0.apex + 140} r={4} fill={mix(c.goldSoft, "#FFFFFF", 0.3)} stroke="none" className="scn-breathe" style={vars({ "--i": "7.4s", "--p": "3.6s", "--lo": 0.45 })} />
                </g>
              </g>
            </g>
          )}

          {/* drifting gold motes */}
          {!hero &&
            motes.map((m, i) => (
              <circle
                key={i}
                cx={m.x}
                cy={m.y}
                r={m.r}
                fill={c.goldSoft}
                className="scn-mote"
                style={vars({ "--p": `${m.p}s`, "--i": `${m.i}s`, "--fx": `${m.fx}px` })}
              />
            ))}
        </g>
      </svg>
    </SceneRoot>
  );
}

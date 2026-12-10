"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import { frame, mix, SceneRoot, sceneColors, seeded, vars, type SceneColors } from "./shared";
import type { SceneProps } from "./types";

/*
 * Dholak Raat — a mirror-work kaleidoscope with truck-art bands, pulsing at
 * 110 bpm. Three ring layers spin in from the centre, then counter-rotate
 * slowly while the whole rosette kicks on every beat and mirror glints chase
 * around the outer ring. Bands of chevrons, flowers and scallops slide past.
 * Colours: ink ground, gold (turmeric), blush (fuchsia), blushDeep (truck teal).
 */

const BEAT = 60 / 110; // seconds
const TAU = Math.PI * 2;
const r1 = (n: number) => Math.round(n * 100) / 100;

function polar(r: number, a: number): [number, number] {
  return [r1(Math.cos(a) * r), r1(Math.sin(a) * r)];
}

/** Ogee petal pointing outward along angle a, from r0 to r1. */
function petal(r0: number, rOut: number, a: number, width: number) {
  const [bx, by] = polar(r0, a);
  const [tx, ty] = polar(rOut, a);
  const mid = r0 + (rOut - r0) * 0.45;
  const [lx, ly] = polar(mid, a - width);
  const [rx, ry] = polar(mid, a + width);
  const [ltx, lty] = polar(rOut - (rOut - r0) * 0.15, a - width * 0.35);
  const [rtx, rty] = polar(rOut - (rOut - r0) * 0.15, a + width * 0.35);
  return `M${bx} ${by} C${lx} ${ly} ${ltx} ${lty} ${tx} ${ty} C${rtx} ${rty} ${rx} ${ry} ${bx} ${by}Z`;
}

function lozenge(r0: number, rOut: number, a: number, width: number) {
  const p = [polar(r0, a), polar((r0 + rOut) / 2, a - width), polar(rOut, a), polar((r0 + rOut) / 2, a + width)];
  return `M${p.map(([x, y]) => `${x} ${y}`).join(" L")}Z`;
}

function star(n: number, rOut: number, rIn: number, rot = 0) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const [x, y] = polar(i % 2 ? rIn : rOut, rot + (i / (n * 2)) * TAU);
    pts.push(`${x},${y}`);
  }
  return pts.join(" ");
}

/** A mirror: a small disc with a rim and an off-centre glint. */
function Mirror({ x, y, r, c, glint }: { x: number; y: number; r: number; c: SceneColors; glint?: CSSProperties }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={mix(c.ink, c.page, 0.35)} stroke={c.gold} strokeWidth={r * 0.28} />
      <circle cx={x} cy={y} r={r * 0.62} fill={mix(c.page, "#FFFFFF", 0.6)} className={glint ? "scn-kal-glint" : undefined} style={glint} />
      <circle cx={x - r * 0.25} cy={y - r * 0.25} r={r * 0.18} fill="#FFFFFF" />
    </g>
  );
}

function OuterRing({ c, chase }: { c: SceneColors; chase: boolean }) {
  const n = 16;
  return (
    <g>
      <circle r={97} fill="none" stroke={c.gold} strokeWidth={0.6} strokeDasharray="0.6 2.4" strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU;
        const a2 = a + TAU / n / 2;
        const [mx, my] = polar(88, a2);
        return (
          <g key={i}>
            <path d={petal(64, 95, a, 0.17)} fill={i % 2 ? c.blush : c.gold} />
            <path d={petal(70, 89, a, 0.09)} fill={i % 2 ? mix(c.blush, c.page, 0.3) : mix(c.gold, c.page, 0.35)} />
            <path d={lozenge(66, 80, a2, 0.07)} fill={c.blushDeep} stroke={c.gold} strokeWidth={0.5} />
            <Mirror
              x={mx}
              y={my}
              r={3.4}
              c={c}
              glint={chase ? vars({ "--p": `${BEAT * 8}s`, "--i": `${3 + (i * BEAT) / 2}s` }) : undefined}
            />
          </g>
        );
      })}
    </g>
  );
}

function MidRing({ c }: { c: SceneColors }) {
  const n = 12;
  return (
    <g>
      <circle r={62} fill="none" stroke={c.gold} strokeWidth={1.2} />
      {Array.from({ length: n * 2 }, (_, i) => {
        // scalloped edge just inside the gold ring
        const a = (i / (n * 2)) * TAU;
        const [x, y] = polar(59, a);
        return <circle key={`s${i}`} cx={x} cy={y} r={3.9} fill={i % 2 ? c.blush : c.blushDeep} />;
      })}
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU + TAU / n / 2;
        const [dx, dy] = polar(44, a - TAU / n / 2);
        return (
          <g key={i}>
            <path d={lozenge(34, 55, a, 0.2)} fill={c.blushDeep} stroke={c.gold} strokeWidth={1} />
            <path d={lozenge(39, 50, a, 0.11)} fill={c.gold} />
            <circle cx={dx} cy={dy} r={1.6} fill={c.page} />
          </g>
        );
      })}
    </g>
  );
}

function CoreRing({ c }: { c: SceneColors }) {
  return (
    <g>
      <circle r={32} fill={mix(c.ink, c.blush, 0.18)} stroke={c.gold} strokeWidth={0.8} />
      <polygon points={star(8, 30, 17)} fill={c.blush} />
      <polygon points={star(8, 24, 14, TAU / 16)} fill={c.gold} />
      {Array.from({ length: 8 }, (_, i) => {
        const [x, y] = polar(21, (i / 8) * TAU + TAU / 16);
        return <circle key={i} cx={x} cy={y} r={1.5} fill={c.blushDeep} />;
      })}
      <circle r={11} fill={c.blushDeep} stroke={c.page} strokeWidth={0.8} />
      <g className="scn-kal-pulse" style={vars({ "--i": "3s" })}>
        <Mirror x={0} y={0} r={7} c={c} glint={vars({ "--p": `${BEAT * 2}s`, "--i": "3s" })} />
      </g>
    </g>
  );
}

/** One layer: entrance wrapper → slow turn → svg (beat kick on the whole rosette is applied above). */
function Layer({ children, d, r0, turn, dir }: { children: ReactNode; d: number; r0: number; turn: number; dir: 1 | -1 }) {
  return (
    <div className="scn-kal-ring scn-kal-in" style={vars({ "--d": `${d}s`, "--t": "1.9s", "--r0": `${r0}deg` })}>
      <div className="scn-kal-ring scn-kal-turn" style={vars({ "--p": `${turn}s`, "--dir": `${dir * 360}deg`, position: "absolute", inset: 0 })}>
        <svg viewBox="-100 -100 200 200" width="100%" height="100%" style={{ display: "block" }}>
          {children}
        </svg>
      </div>
    </div>
  );
}

function Rosette({
  c,
  x,
  y,
  size,
  d0,
  chase,
  opacity = 1,
  mini = false,
}: {
  c: SceneColors;
  x: string;
  y: string;
  size: string;
  d0: number;
  chase: boolean;
  opacity?: number;
  mini?: boolean;
}) {
  return (
    <div className="scn-kal-rose" style={vars({ "--x": x, "--y": y, "--s": size, opacity })}>
      {/* ripple on every second beat */}
      <svg className="scn-kal-ring" viewBox="-100 -100 200 200" style={{ overflow: "visible" }}>
        <circle r={100} fill="none" stroke={c.gold} strokeWidth={0.6} opacity={0.5} />
        <circle r={108} fill="none" stroke={c.blush} strokeWidth={0.4} strokeDasharray="1 5" opacity={0.6} />
      </svg>
      <div className="scn-kal-ring scn-kal-beat" style={vars({ "--i": `${d0 + 2.6}s`, "--beat": `${BEAT}s`, position: "absolute", inset: 0 })}>
        {!mini && (
          <Layer d={d0 + 1} r0={120} turn={90} dir={1}>
            <OuterRing c={c} chase={chase} />
          </Layer>
        )}
        <Layer d={d0 + 0.5} r0={-150} turn={70} dir={-1}>
          <MidRing c={c} />
        </Layer>
        <Layer d={d0} r0={200} turn={50} dir={1}>
          <CoreRing c={c} />
        </Layer>
      </div>
    </div>
  );
}

const TILE = 48;

/** A truck-art band: gold rule, chevrons, a teal panel of flowers, scallops. Slides sideways. */
function Band({ c, top, height, flip, d, dir, opacity = 1 }: { c: SceneColors; top: string; height: number; flip?: boolean; d: number; dir: 1 | -1; opacity?: number }) {
  const id = useId().replace(/:/g, "");
  const k = height / 72;
  const shift = TILE * k * 10;
  return (
    <div
      className="scn-kal-band scn-kal-bandin"
      style={vars({ top, height: `${height}px`, "--d": `${d}s`, opacity, transform: flip ? "scaleY(-1)" : undefined })}
    >
      <div
        className="scn-kal-strip scn-kal-slide"
        style={vars({
          width: `calc(100% + ${shift}px)`,
          left: dir === 1 ? `${-shift}px` : 0,
          "--dir": `${shift * dir}px`,
          "--p": `${12 + height / 8}s`,
          "--i": `${d}s`,
        })}
      >
        <svg width="100%" height="100%" style={{ flex: "1 1 100%" }}>
          <defs>
            <pattern id={`b${id}`} width={TILE} height={72} patternUnits="userSpaceOnUse" patternTransform={`scale(${k})`}>
              <rect width={TILE} height={72} fill={c.blushDeep} />
              {/* top rule */}
              <rect width={TILE} height={4} fill={c.gold} />
              <rect y={4} width={TILE} height={1.5} fill={c.ink} />
              {/* chevrons */}
              <rect y={5.5} width={TILE} height={13} fill={c.ink} />
              <polygon points="0,6 12,18 24,6" fill={c.blush} />
              <polygon points="24,6 36,18 48,6" fill={c.gold} />
              <polygon points="12,18 24,6 36,18" fill={mix(c.ink, c.blushDeep, 0.25)} />
              <rect y={18.5} width={TILE} height={1.5} fill={c.gold} />
              {/* flower panel */}
              <g transform="translate(24 40)">
                {Array.from({ length: 5 }, (_, i) => {
                  const a = (i / 5) * TAU - Math.PI / 2;
                  const [x, y] = polar(7, a);
                  return <ellipse key={i} cx={x} cy={y} rx={4.6} ry={6.6} transform={`rotate(${(a * 180) / Math.PI + 90} ${x} ${y})`} fill={c.gold} />;
                })}
                <circle r={4.2} fill={c.blush} />
                <circle r={1.6} fill={c.page} />
              </g>
              {/* leaves between flowers */}
              <path d="M0 40 q-6 -6 -2 -12 q4 6 2 12Z M0 40 q6 6 2 12 q-4 -6 -2 -12Z" fill={mix(c.blushDeep, c.page, 0.45)} />
              <path d="M48 40 q-6 -6 -2 -12 q4 6 2 12Z M48 40 q6 6 2 12 q-4 -6 -2 -12Z" fill={mix(c.blushDeep, c.page, 0.45)} />
              <circle cx={0} cy={26} r={1.4} fill={c.page} />
              <circle cx={48} cy={26} r={1.4} fill={c.page} />
              <circle cx={0} cy={55} r={1.4} fill={c.page} />
              <circle cx={48} cy={55} r={1.4} fill={c.page} />
              {/* scallops */}
              <rect y={60} width={TILE} height={1.5} fill={c.gold} />
              <path d="M0 61.5 a6 6 0 0 0 12 0 a6 6 0 0 0 12 0 a6 6 0 0 0 12 0 a6 6 0 0 0 12 0Z" fill={c.blush} />
              <circle cx={6} cy={63.5} r={1.2} fill={c.gold} />
              <circle cx={18} cy={63.5} r={1.2} fill={c.gold} />
              <circle cx={30} cy={63.5} r={1.2} fill={c.gold} />
              <circle cx={42} cy={63.5} r={1.2} fill={c.gold} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#b${id})`} />
        </svg>
      </div>
    </div>
  );
}

export default function Kaleidoscope({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const { w: fw, h: fh } = frame(slot);
  const rnd = seeded(31 + eventIndex);
  const sparkles = Array.from({ length: slot === "event" ? 10 : 22 }, () => ({
    x: rnd() * 100,
    y: rnd() * 100,
    r: 0.8 + rnd() * 1.4,
    p: BEAT * (4 + Math.floor(rnd() * 4)),
    i: 2 + rnd() * 3,
  }));

  const bg = `radial-gradient(circle at 50% 50%, ${mix(c.ink, c.blush, 0.28)} 0%, ${c.ink} 55%, ${mix(c.ink, "#000000", 0.35)} 100%)`;

  let content: ReactNode;
  if (slot === "opening") {
    content = (
      <>
        <Rosette c={c} x="50%" y="18.2%" size="28cqmin" d0={1.4} chase={false} mini opacity={0.9} />
        <Rosette c={c} x="50%" y="81.8%" size="28cqmin" d0={1.6} chase={false} mini opacity={0.9} />
        <Rosette c={c} x="50%" y="50%" size="98cqmin" d0={0.5} chase />
        <Band c={c} top="0" height={86} d={0.2} dir={1} />
        <Band c={c} top="calc(100% - 86px)" height={86} flip d={0.35} dir={-1} />
      </>
    );
  } else if (slot === "hero") {
    content = (
      <>
        <Rosette c={c} x="100%" y="9%" size="120cqmin" d0={0.2} chase={false} opacity={0.42} />
        <Rosette c={c} x="0%" y="91%" size="120cqmin" d0={0.5} chase={false} opacity={0.42} />
        <Band c={c} top="0" height={44} d={0.1} dir={1} opacity={0.85} />
        <Band c={c} top="calc(100% - 44px)" height={44} flip d={0.2} dir={-1} opacity={0.85} />
      </>
    );
  } else {
    const xs = ["50%", "24%", "76%", "50%"];
    content = (
      <>
        <Rosette c={c} x={xs[eventIndex % 4]} y="50%" size="104cqmin" d0={0.2} chase />
        <Band c={c} top="0" height={40} d={0.1} dir={eventIndex % 2 ? -1 : 1} />
        <Band c={c} top="calc(100% - 40px)" height={40} flip d={0.2} dir={eventIndex % 2 ? 1 : -1} />
      </>
    );
  }

  return (
    <SceneRoot kind="kal" slot={slot} playing={playing} reducedMotion={reducedMotion} background={bg}>
      <svg className="scn-layer" preserveAspectRatio="xMidYMid slice" viewBox={`0 0 ${fw} ${fh}`}>
        {sparkles.map((s, i) => (
          <circle
            key={i}
            cx={(s.x / 100) * fw}
            cy={(s.y / 100) * fh}
            r={s.r}
            fill={i % 3 === 0 ? c.gold : mix(c.page, "#FFFFFF", 0.5)}
            className="scn-twinkle"
            style={vars({ "--p": `${s.p}s`, "--i": `${s.i}s`, "--lo": 0.1 })}
          />
        ))}
      </svg>
      <div className="scn-kal-stage">{content}</div>
    </SceneRoot>
  );
}

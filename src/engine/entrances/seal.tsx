"use client";

import { useId, useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Envelope } from "./envelope";
import { Hint, Shell, pair, seeded, useCopy, useDrag, useEntranceCore, useProgress } from "./shared";

/* ---- geometry (computed once, deterministic) ---- */

const R = 50;
const pt = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
const fmt = (p: [number, number]) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;

const rand = seeded(1771);
const EDGE = Array.from({ length: 84 }, (_, i) => {
  const a = (i / 84) * Math.PI * 2;
  const r = R + 1.8 * Math.sin(a * 7 + 0.6) + 1.2 * Math.sin(a * 13) + (rand() - 0.5) * 1.6;
  return pt(a, r);
});
const SEAL_PATH = `M${EDGE.map(fmt).join("L")}Z`;

const CENTER: [number, number] = [2.5, -1.5];
const CUTS = [-1.45, -0.32, 0.72, 1.62, 2.55, 3.72].map((a) => a + (rand() - 0.5) * 0.25);

/** Each crack: centre → three jagged points → beyond the rim. */
const CRACKS = CUTS.map((a) => {
  const pts: [number, number][] = [CENTER];
  for (const [r, j] of [
    [16, 0.22],
    [31, -0.18],
    [44, 0.12],
  ] as const) {
    pts.push(pt(a + j * (rand() + 0.4), r));
  }
  pts.push(pt(a, 66));
  return pts;
});

const pct = ([x, y]: [number, number]) => `${(((x + 66) / 132) * 100).toFixed(2)}% ${(((y + 66) / 132) * 100).toFixed(2)}%`;

/** Fragment clip-polygons between consecutive cracks (in the 132-unit box). */
const FRAGMENTS = CUTS.map((a0, i) => {
  const a1 = i === CUTS.length - 1 ? CUTS[0] + Math.PI * 2 : CUTS[i + 1];
  const arc: [number, number][] = [];
  for (let k = 1; k < 8; k++) arc.push(pt(a0 + ((a1 - a0) * k) / 8, 66 * 1.42));
  const next = CRACKS[(i + 1) % CRACKS.length];
  const poly = [...CRACKS[i], ...arc, ...[...next].reverse()];
  const mid = (a0 + a1) / 2;
  return {
    clip: `polygon(${poly.map(pct).join(",")})`,
    vars: {
      "--bx": `${(Math.cos(mid) * 26).toFixed(1)}px`,
      "--by": `${(Math.sin(mid) * 22 - 18).toFixed(1)}px`,
      "--dx": `${(Math.cos(mid) * 120).toFixed(1)}px`,
      "--rot": `${((i % 2 ? 1 : -1) * (40 + i * 23)).toFixed(0)}deg`,
      "--d": `${i * 18}ms`,
    } as CSSProperties,
  };
});

function SealFace({ id, initials }: { id: string; initials: string }) {
  return (
    <svg viewBox="-66 -66 132 132" width="100%" height="100%" aria-hidden="true">
      <path d={SEAL_PATH} fill={`url(#${id}-wax)`} />
      <path d={SEAL_PATH} fill={`url(#${id}-sheen)`} />
      <circle r="38" fill={`url(#${id}-well)`} />
      <circle r="38.5" fill="none" stroke="rgb(255 255 255 / 0.28)" strokeWidth="1.2" transform="translate(-0.8 -0.8)" />
      <circle r="38.5" fill="none" stroke="rgb(0 0 0 / 0.35)" strokeWidth="1.2" transform="translate(0.8 0.8)" />
      <circle r="43.5" fill="none" className="ent-seal-beads" strokeWidth="2" strokeDasharray="0.1 4.2" strokeLinecap="round" />
      <text
        y="1"
        textAnchor="middle"
        dominantBaseline="central"
        className="ent-seal-mono"
        fill="rgb(255 255 255 / 0.22)"
        transform="translate(-0.7 -0.9)"
      >
        {initials}
      </text>
      <text y="1" textAnchor="middle" dominantBaseline="central" className="ent-seal-mono" fill="rgb(0 0 0 / 0.55)" transform="translate(0.6 0.8)">
        {initials}
      </text>
      <text y="1" textAnchor="middle" dominantBaseline="central" className="ent-seal-mono ent-seal-mono--ink">
        {initials}
      </text>
    </svg>
  );
}

/** Wax seal on an envelope flap; press & hold (or tap repeatedly) to crack it. */
export function SealEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1200);
  const copy = useCopy(props.config, props.locale);
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const wax = useRef<HTMLDivElement>(null);

  const drive = useProgress((p) => {
    root.current?.style.setProperty("--p", p.toFixed(4));
    if (wax.current) {
      const shake = Math.sin(performance.now() / 32) * p * p * 3.2;
      wax.current.style.transform = `scale(${1 - p * 0.05}) rotate(${shake.toFixed(2)}deg)`;
    }
  });

  const complete = () => {
    if (!core.open()) return;
    drive.set(1);
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      drive.hold({ fill: 1250, drain: 2200, onFull: complete });
    },
    end: (_dx, _dy, { moved, ms }) => {
      drive.release();
      if (!moved && ms < 260 && !core.isOpened()) drive.boost(0.26, { drain: 2200, onFull: complete });
    },
  });

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-seal ent-fades"
      label={copy.label}
      onActivate={complete}
      rootRef={root}
      style={{ "--exit-delay": "900ms", "--exit-dur": "300ms" } as CSSProperties}
      {...pointer}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <radialGradient id={`${id}-wax`} cx="0.38" cy="0.32" r="0.8">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--wax) 70%, white)" }} />
            <stop offset="0.45" style={{ stopColor: "var(--wax)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--wax) 55%, black)" }} />
          </radialGradient>
          <radialGradient id={`${id}-sheen`} cx="0.3" cy="0.22" r="0.35">
            <stop offset="0" stopColor="white" stopOpacity="0.45" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-well`} cx="0.55" cy="0.6" r="0.7">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--wax) 92%, white)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--wax) 75%, black)" }} />
          </radialGradient>
        </defs>
      </svg>

      <p className="ent-seal-kicker" dir={copy.dir}>
        {copy.monthYear}
      </p>

      <Envelope
        initials={copy.initials}
        names={pair(copy)}
        dir={copy.dir}
      >
        <div className="ent-seal-wax">
          <svg className="ent-seal-ring" viewBox="-80 -80 160 160" aria-hidden="true">
            <circle r="74" className="ent-seal-ring__track" />
            <circle r="74" className="ent-seal-ring__fill" pathLength={1} transform="rotate(-90)" />
          </svg>
          <div ref={wax} className="ent-seal-wax__body">
            <div className="ent-seal-shadow" />
            <div className="ent-seal-whole">
              <SealFace id={id} initials={copy.initials} />
            </div>
            {FRAGMENTS.map((f, i) => (
              <div key={i} className="ent-seal-frag" style={{ clipPath: f.clip, ...f.vars }}>
                <SealFace id={id} initials={copy.initials} />
              </div>
            ))}
            <svg className="ent-seal-cracks" viewBox="-66 -66 132 132" aria-hidden="true">
              {CRACKS.map((c, i) => (
                <polyline
                  key={i}
                  points={c.slice(0, -1).map(fmt).join(" ")}
                  pathLength={1}
                  style={{ "--i": i } as CSSProperties}
                />
              ))}
            </svg>
          </div>
        </div>
      </Envelope>

      <Hint show={!core.touched} label={copy.label} motion="hold" dir={copy.dir} />
    </Shell>
  );
}

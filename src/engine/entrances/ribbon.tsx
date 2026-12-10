"use client";

import { useId, useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Envelope } from "./envelope";
import { Hint, Shell, pair, clamp, rubber, springOut, useCopy, useDrag, useEntranceCore, useProgress } from "./shared";

const START = { x: 4, y: 10 };
const END = { x: 46, y: 96 };
const PULL = 170;

function tailPath(p: number, dir: { x: number; y: number }) {
  const ex = END.x + dir.x * p * PULL;
  const ey = END.y + dir.y * p * PULL;
  const vx = ex - START.x;
  const vy = ey - START.y;
  const len = Math.hypot(vx, vy) || 1;
  const ux = vx / len;
  const uy = vy / len;
  const nx = -uy;
  const ny = ux;
  const w0 = 8;
  const w1 = 12 - p * 2;
  const f = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  // gentle sag when slack, straight when pulled taut
  const sag = (1 - clamp(p * 2)) * 10;
  const cx = START.x + vx * 0.5 + nx * sag;
  const cy = START.y + vy * 0.5 + ny * sag;
  return (
    `M${f(START.x + nx * w0, START.y + ny * w0)}` +
    `Q${f(cx + nx * 10, cy + ny * 10)} ${f(ex + nx * w1, ey + ny * w1)}` +
    `L${f(ex - ux * 13, ey - uy * 13)}` +
    `L${f(ex - nx * w1, ey - ny * w1)}` +
    `Q${f(cx - nx * 10, cy - ny * 10)} ${f(START.x - nx * w0, START.y - ny * w0)}Z`
  );
}

/** Satin ribbon tied in a bow around an envelope; pull the tail to untie it. */
export function RibbonEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1200);
  const copy = useCopy(props.config, props.locale);
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const tail = useRef<SVGPathElement>(null);
  const loopL = useRef<SVGGElement>(null);
  const loopR = useRef<SVGGElement>(null);
  const dir = useRef({ x: 0.35, y: 0.94 });
  const height = useRef(844);

  const drive = useProgress((p) => {
    tail.current?.setAttribute("d", tailPath(p, dir.current));
    const q = clamp(p, 0, 1.3);
    if (loopR.current) loopR.current.style.transform = `rotate(${q * 14}deg) scale(${1 - q * 0.55}, ${1 - q * 0.35})`;
    if (loopL.current) loopL.current.style.transform = `rotate(${q * 8}deg) scale(${1 - q * 0.18})`;
    root.current?.style.setProperty("--p", q.toFixed(4));
  });

  const complete = () => {
    if (!core.open()) return;
    drive.to(1.1, 220);
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      drive.stop();
      height.current = root.current?.clientHeight || 844;
    },
    move: (dx, dy) => {
      const down = Math.max(0, dy);
      const d = Math.hypot(dx * 0.9, down);
      if (d > 4) dir.current = { x: dx / Math.max(d, 1), y: down / Math.max(d, 1) };
      const p = (down + Math.abs(dx) * 0.85) / (height.current * 0.3);
      drive.set(rubber(p, 1));
      if (p >= 1.05) complete();
    },
    end: () => {
      if (core.isOpened()) return;
      if (drive.p >= 0.55) return complete();
      drive.to(0, 750, springOut);
    },
  });

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-rib ent-fades"
      label={copy.label}
      onActivate={complete}
      rootRef={root}
      style={{ "--exit-delay": "930ms", "--exit-dur": "260ms" } as CSSProperties}
      {...pointer}
    >
      <p className="ent-seal-kicker" dir={copy.dir}>
        {copy.monthYear}
      </p>
      <Envelope
        initials={copy.initials}
        names={pair(copy)}
        dir={copy.dir}
      >
        <div className="ent-rib-band ent-rib-band--v" />
        <div className="ent-rib-band ent-rib-band--h" />
        <div className="ent-rib-bow">
          <svg viewBox="-100 -100 200 200" width="100%" height="100%" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}-s`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: "var(--rib-hi)" }} />
                <stop offset="0.45" style={{ stopColor: "var(--rib)" }} />
                <stop offset="0.7" style={{ stopColor: "var(--rib-hi)" }} />
                <stop offset="1" style={{ stopColor: "var(--rib-lo)" }} />
              </linearGradient>
              <linearGradient id={`${id}-t`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: "var(--rib-lo)" }} />
                <stop offset="0.35" style={{ stopColor: "var(--rib)" }} />
                <stop offset="1" style={{ stopColor: "var(--rib-hi)" }} />
              </linearGradient>
            </defs>
            <path d="M-6 12L-50 92L-37 86L-30 101L6 16Z" fill={`url(#${id}-t)`} className="ent-rib-stroke" />
            <path ref={tail} d={tailPath(0, { x: 0.35, y: 0.94 })} fill={`url(#${id}-t)`} className="ent-rib-stroke" />
            <g ref={loopL} className="ent-rib-loop">
              <path d="M-6 -4C-30 -48 -94 -52 -90 -8C-87 24 -40 22 -6 6Z" fill={`url(#${id}-s)`} className="ent-rib-stroke" />
              <path d="M-12 -2C-32 -26 -70 -32 -74 -12C-62 -20 -36 -16 -12 4Z" className="ent-rib-fold" />
            </g>
            <g ref={loopR} className="ent-rib-loop">
              <g transform="scale(-1 1)">
                <path d="M-6 -4C-30 -48 -94 -52 -90 -8C-87 24 -40 22 -6 6Z" fill={`url(#${id}-s)`} className="ent-rib-stroke" />
                <path d="M-12 -2C-32 -26 -70 -32 -74 -12C-62 -20 -36 -16 -12 4Z" className="ent-rib-fold" />
              </g>
            </g>
            <rect x="-14" y="-16" width="28" height="32" rx="9" fill={`url(#${id}-s)`} className="ent-rib-stroke" />
            <path d="M-8 -9Q0 -4 8 -9M-8 9Q0 4 8 9" className="ent-rib-crease" />
          </svg>
        </div>
      </Envelope>
      <Hint show={!core.touched} label={copy.label} motion="pull" dir={copy.dir} />
    </Shell>
  );
}

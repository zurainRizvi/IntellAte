"use client";

import { useId, useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Hint, Shell, clamp, easeOutCubic, rubber, springOut, useCopy, useDrag, useEntranceCore, useProgress } from "./shared";

const THRESHOLD = 0.42;

/** Heavy velvet curtains; drag horizontally to part them. */
export function CurtainEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1150);
  const copy = useCopy(props.config, props.locale);
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const width = useRef(390);
  const startP = useRef(0);

  const drive = useProgress((p) => {
    const v = clamp(p, 0, 1.2);
    const s = 1 - 0.8 * Math.min(1, v);
    const skew = v * 2.4;
    if (left.current) left.current.style.transform = `scaleX(${s}) skewX(${skew}deg)`;
    if (right.current) right.current.style.transform = `scaleX(${s}) skewX(${-skew}deg)`;
    root.current?.style.setProperty("--p", v.toFixed(4));
  });

  const complete = () => {
    if (!core.open()) return;
    drive.to(1, 650, easeOutCubic);
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      drive.stop();
      startP.current = drive.p;
      width.current = root.current?.clientWidth || 390;
    },
    move: (dx) => {
      drive.set(rubber(clamp(startP.current + Math.abs(dx) / (width.current * 0.46), 0, 2), 1));
    },
    end: (_dx, _dy, { moved }) => {
      if (drive.p >= THRESHOLD) return complete();
      if (!moved) {
        // A tap: tug the curtains slightly so the guest feels the weight.
        drive.to(0.12, 260, easeOutCubic, () => drive.to(0, 700, springOut));
        return;
      }
      drive.to(0, 800, springOut);
    },
  });

  const fab = { "--exit-delay": "820ms", "--exit-dur": "330ms" } as CSSProperties;

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-cur ent-fades"
      label={copy.label}
      onActivate={complete}
      rootRef={root}
      style={fab}
      {...pointer}
    >
      <div className="ent-cur-glow" />
      <div className="ent-cur-side ent-cur-side--l">
        <div ref={left} className="ent-cur-panel ent-cur-panel--l" />
      </div>
      <div className="ent-cur-side ent-cur-side--r">
        <div ref={right} className="ent-cur-panel ent-cur-panel--r" />
      </div>

      <div className="ent-cur-valance">
        <svg viewBox="0 0 400 130" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-v`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--e-blush-deep) 45%, black)" }} />
              <stop offset="0.55" style={{ stopColor: "color-mix(in oklab, var(--e-blush-deep) 80%, black)" }} />
              <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--e-blush-deep) 62%, black)" }} />
            </linearGradient>
            <pattern id={`${id}-pl`} width="22" height="130" patternUnits="userSpaceOnUse">
              <rect width="22" height="130" fill="transparent" />
              <rect x="0" width="5" height="130" fill="rgb(0 0 0 / 0.16)" />
              <rect x="12" width="4" height="130" fill="rgb(255 255 255 / 0.06)" />
            </pattern>
          </defs>
          <path
            d="M0 0H400V92Q375 122 350 96Q325 122 300 96Q275 122 250 96Q225 122 200 96Q175 122 150 96Q125 122 100 96Q75 122 50 96Q25 122 0 92Z"
            fill={`url(#${id}-v)`}
          />
          <path
            d="M0 0H400V92Q375 122 350 96Q325 122 300 96Q275 122 250 96Q225 122 200 96Q175 122 150 96Q125 122 100 96Q75 122 50 96Q25 122 0 92Z"
            fill={`url(#${id}-pl)`}
          />
          <path
            d="M0 86Q25 116 50 90Q75 116 100 90Q125 116 150 90Q175 116 200 90Q225 116 250 90Q275 116 300 90Q325 116 350 90Q375 116 400 86"
            fill="none"
            stroke="var(--e-gold)"
            strokeWidth="2.2"
            vectorEffect="non-scaling-stroke"
          />
          <path d="M0 14H400" stroke="var(--e-gold)" strokeWidth="1.2" strokeDasharray="1 5" vectorEffect="non-scaling-stroke" />
        </svg>
        {[50, 150, 250, 350].map((x) => (
          <span key={x} className="ent-cur-tassel" style={{ left: `${x / 4}%` }} />
        ))}
      </div>

      <div className="ent-cur-medal">
        <span className="ent-cur-medal__ring">
          <span className="ent-display ent-cur-medal__initials">{copy.initials}</span>
        </span>
        {copy.monthYear ? (
          <span className="ent-cur-medal__date" dir={copy.dir}>
            {copy.monthYear}
          </span>
        ) : null}
      </div>

      <Hint show={!core.touched} label={copy.label} motion="part" dir={copy.dir} />
    </Shell>
  );
}

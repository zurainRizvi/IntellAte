"use client";

import { useId, useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Hint, Shell, easeOutCubic, useCopy, useDrag, useEntranceCore, useProgress } from "./shared";

const ARCH = "M0 460V160C0 92 52 54 110 34C130 27 143 16 150 0C157 16 170 27 190 34C248 54 300 92 300 160V460Z";
const HALF = "M0 460V160C0 92 52 54 110 34C130 27 143 16 150 0V460Z";

function Shutter({ id, side }: { id: string; side: "l" | "r" }) {
  const flip = side === "r" ? "translate(150 0) scale(-1 1)" : undefined;
  return (
    <svg viewBox="0 0 150 460" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
      <g transform={flip}>
        <path d={HALF} fill={`url(#${id}-wood)`} mask={`url(#${id}-jali)`} />
        {/* carved lower panels */}
        <rect x="24" y="330" width="102" height="48" rx="3" className="ent-jh-panel" />
        <rect x="24" y="390" width="102" height="52" rx="3" className="ent-jh-panel" />
        <path d={HALF} fill="none" className="ent-jh-edge" vectorEffect="non-scaling-stroke" />
        <path d="M14 312H150" className="ent-jh-edge" vectorEffect="non-scaling-stroke" />
        <circle cx="136" cy="320" r="5" className="ent-jh-knob" />
      </g>
    </svg>
  );
}

/** Carved jali shutters in a Mughal arch; touch & hold to swing them open. */
export function JharokaEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1150);
  const copy = useCopy(props.config, props.locale);
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);

  const drive = useProgress((p) => {
    const a = 6 * p + 96 * Math.pow(Math.min(p, 1.3), 2.2);
    if (left.current) left.current.style.transform = `perspective(1100px) rotateY(${-a}deg)`;
    if (right.current) right.current.style.transform = `perspective(1100px) rotateY(${a}deg)`;
    root.current?.style.setProperty("--p", Math.min(1, p).toFixed(4));
  });

  const complete = () => {
    if (!core.open()) return;
    drive.to(1.18, 700, easeOutCubic);
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      drive.hold({ fill: 1700, drain: 1100, onFull: complete });
    },
    end: () => drive.release(),
  });

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-jh ent-fades"
      label={copy.label}
      onActivate={complete}
      rootRef={root}
      style={{ "--exit-delay": "850ms", "--exit-dur": "300ms" } as CSSProperties}
      {...pointer}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--wood) 80%, white)" }} />
            <stop offset="0.5" style={{ stopColor: "var(--wood)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--wood) 70%, black)" }} />
          </linearGradient>
          <pattern id={`${id}-holes`} width="20" height="20" patternUnits="userSpaceOnUse" x="5" y="0">
            <polygon
              points="10,2.6 12.1,7.9 17.4,10 12.1,12.1 10,17.4 7.9,12.1 2.6,10 7.9,7.9"
              fill="black"
            />
            <path d="M0 0L2.4 0L0 2.4ZM20 0L17.6 0L20 2.4ZM0 20L2.4 20L0 17.6ZM20 20L17.6 20L20 17.6Z" fill="black" />
          </pattern>
          <mask id={`${id}-jali`} maskUnits="userSpaceOnUse" x="0" y="0" width="150" height="460">
            <rect width="150" height="460" fill="white" />
            <rect x="0" y="0" width="150" height="312" fill={`url(#${id}-holes)`} />
            <path d={HALF} fill="none" stroke="white" strokeWidth="26" />
            <rect x="0" y="300" width="150" height="160" fill="white" />
            <rect x="140" y="0" width="10" height="460" fill="white" />
          </mask>
          <radialGradient id={`${id}-glow`} cx="0.5" cy="0.42" r="0.65">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--e-gold-soft) 35%, white)" }} />
            <stop offset="0.55" style={{ stopColor: "color-mix(in oklab, var(--e-gold-soft) 85%, white)" }} />
            <stop offset="1" style={{ stopColor: "var(--e-gold)" }} />
          </radialGradient>
        </defs>
      </svg>

      <div className="ent-jh-rays" />

      <div className="ent-jh-window">
        <svg className="ent-jh-frame" viewBox="-40 -96 380 606" aria-hidden="true">
          {/* chhajja canopy and dome */}
          <path d="M150 -92C138 -80 136 -70 150 -64C164 -70 162 -80 150 -92Z" className="ent-jh-gold" />
          <path d="M70 -20C70 -60 108 -66 150 -66C192 -66 230 -60 230 -20Z" className="ent-jh-stone ent-jh-stone--deep" />
          <path d="M-34 -8H334L318 -22H-18Z" className="ent-jh-stone" />
          <path d="M-36 -8H336V4H-36Z" className="ent-jh-stone ent-jh-stone--deep" />
          {/* arch surround */}
          <path d={`M-26 476V150C-26 70 40 30 102 12C126 4 142 -6 150 -16C158 -6 174 4 198 12C260 30 326 70 326 150V476Z`} className="ent-jh-stone" />
          <path d={ARCH} transform="translate(-9 -12) scale(1.06 1.026)" className="ent-jh-line" vectorEffect="non-scaling-stroke" />
          {/* opening itself: dim interior */}
          <path d={ARCH} className="ent-jh-dark" />
          <path d={ARCH} fill={`url(#${id}-glow)`} className="ent-jh-lit" />
          {/* sill and brackets */}
          <path d="M-40 470H340V492H-40Z" className="ent-jh-stone ent-jh-stone--deep" />
          <path d="M-20 492H40C40 510 20 510 10 506C0 502 -10 500 -20 492ZM260 492H320C310 500 300 502 290 506C280 510 260 510 260 492Z" className="ent-jh-stone" />
          <path d="M-40 470H340" className="ent-jh-line" vectorEffect="non-scaling-stroke" />
        </svg>

        <div className="ent-jh-opening">
          <div className="ent-jh-reveal">
            <span className="ent-display ent-jh-mono">{copy.initials}</span>
          </div>
          <div ref={left} className="ent-jh-shutter ent-jh-shutter--l">
            <Shutter id={id} side="l" />
          </div>
          <div ref={right} className="ent-jh-shutter ent-jh-shutter--r">
            <Shutter id={id} side="r" />
          </div>
        </div>
      </div>

      <div className="ent-jh-flood" />
      <Hint show={!core.touched} label={copy.label} motion="hold" dir={copy.dir} />
    </Shell>
  );
}

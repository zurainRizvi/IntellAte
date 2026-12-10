"use client";

import { useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Hint, Shell, clamp, easeInCubic, easeOutCubic, springOut, useCopy, useDrag, useEntranceCore, useProgress } from "./shared";

function Knocker() {
  return (
    <svg className="ent-gate-knocker" viewBox="-30 -30 60 76" aria-hidden="true">
      <circle r="13" className="ent-gate-brass" />
      <circle r="7" className="ent-gate-brass-dark" />
      <path d="M-4 10L-6 18H6L4 10Z" className="ent-gate-brass" />
      <circle cy="30" r="15" className="ent-gate-ring" />
      <circle cy="30" r="15" className="ent-gate-ring-hi" />
    </svg>
  );
}

/** Tall studded double doors; push up (or hold, two fingers faster) to open them inward. */
export function GateEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1200);
  const copy = useCopy(props.config, props.locale);
  const root = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const height = useRef(844);
  const mode = useRef<"hold" | "drag">("hold");
  const startP = useRef(0);

  const drive = useProgress((p) => {
    // heavy doors: a little give first, then they swing
    const a = 4 * clamp(p * 4) + 84 * easeInCubic(clamp(p, 0, 1.15) / 1.15) * 1.15;
    const rumble = p > 0 && p < 0.35 && !core.isOpened() ? Math.sin(performance.now() / 23) * 0.35 : 0;
    if (left.current) left.current.style.transform = `perspective(1300px) rotateY(${(a + rumble).toFixed(2)}deg)`;
    if (right.current) right.current.style.transform = `perspective(1300px) rotateY(${(-a - rumble).toFixed(2)}deg)`;
    root.current?.style.setProperty("--p", clamp(p).toFixed(4));
  });

  const complete = () => {
    if (!core.open()) return;
    drive.to(1.15, 800, easeOutCubic);
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      height.current = root.current?.clientHeight || 844;
      mode.current = "hold";
      drive.hold({ fill: 1800, drain: 900, onFull: complete });
    },
    count: (n) => {
      if (mode.current === "hold") drive.setRate(n >= 2 ? 2.2 : 1);
    },
    move: (_dx, dy) => {
      if (mode.current === "hold" && dy < -10) {
        mode.current = "drag";
        startP.current = drive.p;
      }
      if (mode.current === "drag") {
        const p = Math.max(0, startP.current + -dy / (height.current * 0.34));
        drive.set(p);
        if (p >= 1) complete();
      }
    },
    end: () => {
      if (core.isOpened()) return;
      if (mode.current === "drag") {
        if (drive.p >= 0.5) return complete();
        drive.to(0, 900, springOut);
      } else {
        drive.release();
      }
    },
  });

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-gate ent-fades"
      label={copy.label}
      onActivate={complete}
      rootRef={root}
      style={{ "--exit-delay": "950ms", "--exit-dur": "250ms" } as CSSProperties}
      {...pointer}
    >
      <div className="ent-gate-plaque">
        <span className="ent-display">{copy.initials}</span>
      </div>
      <div className="ent-gate-arch">
        <div className="ent-gate-light">
          <span className="ent-gate-rays" />
        </div>
        <div ref={left} className="ent-gate-door ent-gate-door--l">
          <span className="ent-gate-studs" />
          <span className="ent-gate-strap ent-gate-strap--a" />
          <span className="ent-gate-strap ent-gate-strap--b" />
          <Knocker />
        </div>
        <div ref={right} className="ent-gate-door ent-gate-door--r">
          <span className="ent-gate-studs" />
          <span className="ent-gate-strap ent-gate-strap--a" />
          <span className="ent-gate-strap ent-gate-strap--b" />
          <Knocker />
        </div>
      </div>
      <div className="ent-gate-step" />
      <div className="ent-gate-flood" />
      <Hint show={!core.touched} label={copy.label} motion="up" dir={copy.dir} />
    </Shell>
  );
}

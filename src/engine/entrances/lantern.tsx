"use client";

import { useId, useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Hint, Shell, clamp, seeded, springOut, useCopy, useDrag, useEntranceCore, useProgress } from "./shared";

const SKYLINE =
  "M0 160V128H24V112Q34 98 44 112V128H70V104H74V70L78 62L82 70V104H86V120H120V106Q132 92 144 106V120H150V58L155 46L160 58V120H166V100Q166 62 200 50Q234 62 234 100V120H240V58L245 46L250 58V120H256V106Q268 92 280 106V120H314V104H318V70L322 62L326 70V104H330V128H356V112Q366 98 376 112V128H400V160Z";
const HILLS = "M0 160V132Q50 116 110 128T230 122T330 126T400 120V160Z";
const WINDOWS: [number, number][] = [
  [30, 120],
  [38, 120],
  [126, 112],
  [137, 112],
  [182, 92],
  [196, 104],
  [212, 92],
  [262, 112],
  [274, 112],
  [362, 120],
];

const rand = seeded(4242);
const CROWD = Array.from({ length: 9 }, (_, i) => ({
  x: 6 + ((i * 37 + rand() * 18) % 88),
  s: 0.28 + rand() * 0.3,
  delay: Math.round(rand() * 320),
  dur: Math.round(880 + rand() * 260),
  sway: (rand() - 0.5) * 30,
}));

function LanternArt({ id }: { id: string }) {
  return (
    <svg viewBox="-50 -70 100 140" width="100%" height="100%" aria-hidden="true">
      <path d="M-30 -50Q0 -62 30 -50L38 40Q0 52 -38 40Z" fill={`url(#${id}-paper)`} />
      <path d="M-15 -55Q-19 0 -20 45M0 -57V47M15 -55Q19 0 20 45" className="ent-lan-rib" />
      <path d="M-34 -10Q0 -2 34 -10M-36 18Q0 26 36 18" className="ent-lan-rib ent-lan-rib--soft" />
      <ellipse cy="-51" rx="30" ry="5" className="ent-lan-rim" />
      <ellipse cy="41" rx="38" ry="6.5" className="ent-lan-ring" />
      <ellipse cy="47" rx="4.5" ry="8" fill={`url(#${id}-flame)`} className="ent-lan-flame" />
    </svg>
  );
}

/** A paper lantern at dusk; swipe up or hold to release it into the sky. */
export function LanternEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1200);
  const copy = useCopy(props.config, props.locale);
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);
  const lantern = useRef<HTMLDivElement>(null);
  const height = useRef(844);
  const mode = useRef<"hold" | "drag">("hold");
  const startP = useRef(0);

  const drive = useProgress((p) => {
    const h = height.current;
    const y = -p * h * 0.3;
    const sway = Math.sin(performance.now() / 520) * 4 * clamp(p * 2);
    if (lantern.current) {
      lantern.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotate(${sway.toFixed(2)}deg) scale(${(1 - clamp(p, 0, 3) * 0.06).toFixed(3)})`;
    }
    root.current?.style.setProperty("--p", clamp(p).toFixed(4));
  });

  const complete = () => {
    if (!core.open()) return;
    height.current = root.current?.clientHeight || 844;
    drive.to(3.6, 1150, (t) => t * t * 0.55 + t * 0.45);
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      height.current = root.current?.clientHeight || 844;
      mode.current = "hold";
      startP.current = drive.p;
      drive.hold({ fill: 1500, drain: 1300, onFull: complete });
    },
    move: (_dx, dy) => {
      if (mode.current === "hold" && dy < -10) {
        mode.current = "drag";
        startP.current = drive.p;
      }
      if (mode.current === "drag") {
        const p = Math.max(0, startP.current + -dy / (height.current * 0.3));
        drive.set(p);
        if (p >= 1) complete();
      }
    },
    end: () => {
      if (core.isOpened()) return;
      if (mode.current === "drag") {
        if (drive.p >= 0.5) return complete();
        drive.to(0, 1000, springOut);
      } else {
        drive.release();
      }
    },
  });

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-lan ent-fades"
      label={copy.label}
      onActivate={complete}
      rootRef={root}
      style={{ "--exit-delay": "1000ms", "--exit-dur": "200ms" } as CSSProperties}
      {...pointer}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <radialGradient id={`${id}-paper`} cx="0.5" cy="0.78" r="0.85">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--e-gold-soft) 40%, white)" }} />
            <stop offset="0.4" style={{ stopColor: "var(--e-gold-soft)" }} />
            <stop offset="0.8" style={{ stopColor: "var(--e-gold)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--e-gold) 60%, var(--e-blush-deep))" }} />
          </radialGradient>
          <radialGradient id={`${id}-flame`} cx="0.5" cy="0.7" r="0.6">
            <stop offset="0" stopColor="white" />
            <stop offset="0.6" style={{ stopColor: "var(--e-gold-soft)" }} />
            <stop offset="1" style={{ stopColor: "var(--e-gold)" }} />
          </radialGradient>
        </defs>
      </svg>

      <div className="ent-lan-sky" />
      <div className="ent-lan-stars" />
      <div className="ent-lan-moon" />

      <div className="ent-lan-crowd" aria-hidden="true">
        {CROWD.map((c, i) => (
          <div
            key={i}
            className="ent-lan-mini"
            style={
              {
                left: `${c.x}%`,
                "--s": c.s,
                "--sway": `${c.sway}px`,
                animationDelay: `${c.delay}ms`,
                animationDuration: `${c.dur}ms`,
              } as CSSProperties
            }
          >
            <span className="ent-lan-glow" />
            <LanternArt id={id} />
          </div>
        ))}
      </div>

      <svg className="ent-lan-city" viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d={HILLS} className="ent-lan-hills" />
        <path d={SKYLINE} className="ent-lan-skyline" />
        <path d="M200 50V36" className="ent-lan-spire" />
        <circle cx="200" cy="33" r="2.4" className="ent-lan-window" />
        {WINDOWS.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x - 1.6} y={y} width="3.2" height="5" rx="1.6" className="ent-lan-window" />
        ))}
      </svg>

      <div className="ent-lan-title" dir={copy.dir}>
        <span className="ent-display ent-lan-initials">{copy.initials}</span>
        <span className="ent-lan-date">{copy.monthYear}</span>
      </div>

      <div ref={lantern} className="ent-lan-hero">
        <span className="ent-lan-glow ent-lan-glow--hero" />
        <LanternArt id={id} />
      </div>

      <div className="ent-lan-dawn" />
      <Hint show={!core.touched} label={copy.label} motion="up" dir={copy.dir} />
    </Shell>
  );
}

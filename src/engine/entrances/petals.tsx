"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Hint, Shell, seeded, useCopy, useDrag, useEntranceCore } from "./shared";

type Ring = { count: number; len: number; width: number; offset: number; turn: number; tone: "outer" | "mid" | "inner"; speed: number };

const RINGS: Ring[] = [
  { count: 10, len: 124, width: 70, offset: 10, turn: 0, tone: "outer", speed: 760 },
  { count: 8, len: 100, width: 62, offset: 4, turn: 22.5, tone: "mid", speed: 900 },
  { count: 6, len: 70, width: 50, offset: 0, turn: 10, tone: "inner", speed: 1040 },
];

const rand = seeded(909);
const PETALS = RINGS.flatMap((ring, r) =>
  Array.from({ length: ring.count }, (_, i) => {
    const a = ring.turn + (360 / ring.count) * i + (rand() - 0.5) * 6;
    return {
      ring: r,
      ...ring,
      a,
      speed: ring.speed * (0.8 + rand() * 0.45),
      spin: (rand() < 0.5 ? -1 : 1) * (160 + rand() * 420),
      flip: 5 + rand() * 9,
      delay: r * 0.035 + rand() * 0.03,
    };
  }),
);

const PETAL = "M0 0C-24 -14 -31 -62 -8 -96Q0 -90 8 -96C31 -62 24 -14 0 0Z";

/** A closed bloom; one tap bursts the petals outward to reveal the monogram. */
export function PetalsEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1200);
  const copy = useCopy(props.config, props.locale);
  const id = useId().replace(/:/g, "");
  const bloom = useRef<HTMLDivElement>(null);
  const petals = useRef<(HTMLDivElement | null)[]>([]);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const burst = () => {
    if (!core.open()) return;
    bloom.current?.setAttribute("data-press", "false");
    const state = PETALS.map((p) => {
      const rad = (p.a * Math.PI) / 180;
      return { x: 0, y: 0, vx: Math.sin(rad) * p.speed, vy: -Math.cos(rad) * p.speed - 140, rot: 0 };
    });
    const t0 = performance.now();
    let last = t0;
    const step = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      PETALS.forEach((p, i) => {
        const el = petals.current[i];
        if (!el) return;
        const s = state[i];
        const lt = t - p.delay;
        if (lt > 0) {
          const drag = Math.exp(-2.6 * dt);
          s.vx *= drag;
          s.vy = s.vy * drag + 1500 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += p.spin * dt;
        }
        const k = Math.max(0, lt);
        const flipX = 0.35 + 0.65 * Math.abs(Math.cos(k * p.flip));
        const scale = 1 - Math.min(0.35, k * 0.35);
        el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) rotate(${(p.a + s.rot).toFixed(1)}deg) translateY(${-p.offset}px) scale(${(flipX * scale).toFixed(3)}, ${scale.toFixed(3)})`;
        el.style.opacity = String(Math.max(0, 1 - Math.max(0, k - 0.55) / 0.45));
      });
      if (t < 1.15) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      bloom.current?.setAttribute("data-press", "true");
    },
    end: () => {
      bloom.current?.setAttribute("data-press", "false");
      burst();
    },
  });

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-pet ent-fades"
      label={copy.label}
      onActivate={burst}
      style={{ "--exit-delay": "950ms", "--exit-dur": "250ms" } as CSSProperties}
      {...pointer}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-outer`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" style={{ stopColor: "var(--e-blush)" }} />
            <stop offset="0.65" style={{ stopColor: "var(--e-blush-soft)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--e-blush-soft) 60%, white)" }} />
          </linearGradient>
          <linearGradient id={`${id}-mid`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" style={{ stopColor: "var(--e-blush-deep)" }} />
            <stop offset="0.7" style={{ stopColor: "var(--e-blush)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--e-blush) 70%, white)" }} />
          </linearGradient>
          <linearGradient id={`${id}-inner`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--e-blush-deep) 70%, black)" }} />
            <stop offset="1" style={{ stopColor: "var(--e-blush-deep)" }} />
          </linearGradient>
        </defs>
      </svg>

      <svg className="ent-pet-mandala" viewBox="-200 -200 400 400" aria-hidden="true">
        <circle r="190" />
        <circle r="176" strokeDasharray="1 7" />
        <circle r="150" />
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d="M0 -150Q10 -165 0 -176Q-10 -165 0 -150Z" transform={`rotate(${i * 15})`} />
        ))}
      </svg>

      <div className="ent-pet-core">
        <span className="ent-pet-flash" />
        <span className="ent-display ent-pet-initials">{copy.initials}</span>
        <span className="ent-pet-date" dir={copy.dir}>
          {copy.monthYear}
        </span>
      </div>

      <div ref={bloom} className="ent-pet-bloom" data-press="false">
        <div className="ent-pet-spin">
          {PETALS.map((p, i) => (
            <div
              key={i}
              ref={(el) => {
                petals.current[i] = el;
              }}
              className={`ent-pet-petal ent-pet-petal--${p.tone}`}
              style={{
                width: p.width,
                height: p.len,
                marginLeft: -p.width / 2,
                marginTop: -p.len,
                transform: `rotate(${p.a}deg) translateY(${-p.offset}px)`,
              }}
            >
              <svg viewBox="-32 -100 64 100" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
                <path d={PETAL} fill={`url(#${id}-${p.tone})`} className="ent-pet-shape" />
                <path d="M0 -4Q-2 -40 0 -78" className="ent-pet-vein" />
              </svg>
            </div>
          ))}
          <span className="ent-pet-bud" />
        </div>
      </div>

      <Hint show={!core.touched} label={copy.label} motion="tap" dir={copy.dir} />
    </Shell>
  );
}

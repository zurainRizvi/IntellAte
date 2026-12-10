"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { Pointer } from "lucide-react";
import { tx, type CardConfig } from "@/engine/schema";
import type { EntranceProps } from "./types";
import "./entrances.css";

/* ------------------------------------------------------------------ maths */

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInCubic = (t: number) => t * t * t;
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Damped spring that settles on 1 with a soft overshoot. */
export const springOut = (t: number) => (t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(9.5 * t));
/** Rubber-band resistance for values past their limit. */
export const rubber = (v: number, limit = 1) => (v <= limit ? v : limit + (1 - Math.exp(-(v - limit) * 3)) / 3);

/** Deterministic PRNG so decorative scatter is stable between renders. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------- progress driver */

type Ease = (t: number) => number;

/**
 * One number (0…1, sometimes beyond) that an entrance renders from. It can be
 * filled by holding, drained when released, nudged by taps, set by drags, or
 * tweened. It writes to the DOM through `apply` and never triggers React renders.
 */
export class Progress {
  p = 0;
  private raf = 0;
  private last = 0;
  private mode: "idle" | "hold" | "drain" | "tween" = "idle";
  private fill = 1500;
  private drainMs = 900;
  private rate = 1;
  private onFull?: () => void;
  private tw: { from: number; to: number; start: number; dur: number; ease: Ease; done?: () => void } | null = null;

  private apply: (p: number) => void = () => {};

  /** Point the driver at the latest render callback. */
  bind(apply: (p: number) => void) {
    this.apply = apply;
  }

  get holding() {
    return this.mode === "hold";
  }

  hold(opts: { fill: number; drain: number; rate?: number; onFull: () => void }) {
    this.fill = opts.fill;
    this.drainMs = opts.drain;
    this.rate = opts.rate ?? 1;
    this.onFull = opts.onFull;
    this.mode = "hold";
    this.kick();
  }

  setRate(rate: number) {
    this.rate = rate;
  }

  release() {
    if (this.mode === "hold") {
      this.mode = "drain";
      this.kick();
    }
  }

  /** Add a step (e.g. a tap); drains afterwards unless held. */
  boost(dv: number, opts: { drain: number; onFull: () => void }) {
    this.drainMs = opts.drain;
    this.p = clamp(this.p + dv);
    this.apply(this.p);
    if (this.p >= 1) {
      this.stop();
      opts.onFull();
      return;
    }
    if (this.mode !== "hold") this.mode = "drain";
    this.kick();
  }

  set(v: number) {
    this.stop();
    this.p = v;
    this.apply(v);
  }

  to(target: number, dur: number, ease: Ease = easeOutCubic, done?: () => void) {
    this.tw = { from: this.p, to: target, start: performance.now(), dur, ease, done };
    this.mode = "tween";
    this.kick();
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.mode = "idle";
    this.tw = null;
  }

  private kick() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min(48, now - this.last);
    this.last = now;
    switch (this.mode) {
      case "hold":
        this.p = Math.min(1, this.p + (dt / this.fill) * this.rate);
        if (this.p >= 1) {
          this.apply(1);
          this.mode = "idle";
          this.onFull?.();
          return;
        }
        break;
      case "drain":
        this.p = Math.max(0, this.p - dt / this.drainMs);
        if (this.p <= 0) {
          this.apply(0);
          this.mode = "idle";
          return;
        }
        break;
      case "tween": {
        const tw = this.tw;
        if (!tw) return;
        const t = clamp((now - tw.start) / tw.dur);
        this.p = lerp(tw.from, tw.to, tw.ease(t));
        if (t >= 1) {
          this.apply(this.p);
          this.mode = "idle";
          this.tw = null;
          tw.done?.();
          return;
        }
        break;
      }
      default:
        return;
    }
    this.apply(this.p);
    this.raf = requestAnimationFrame(this.tick);
  };
}

/** A Progress whose `apply` always calls the latest callback; stopped on unmount. */
export function useProgress(apply: (p: number) => void) {
  const [driver] = useState(() => new Progress());
  useLayoutEffect(() => {
    driver.bind(apply);
  });
  useEffect(() => () => driver.stop(), [driver]);
  return driver;
}

/* ---------------------------------------------------------- entrance core */

export type Phase = "idle" | "open" | "done";

/**
 * Lifecycle shared by every entrance: `open()` fires `onOpen` exactly once,
 * then after `exitMs` (≤ 1200) fires `onDone` and the entrance renders nothing.
 */
export function useEntranceCore(props: EntranceProps, exitMs: number) {
  const cbs = useRef({ onOpen: props.onOpen, onDone: props.onDone });
  useLayoutEffect(() => {
    cbs.current = { onOpen: props.onOpen, onDone: props.onDone };
  });
  const [phase, setPhase] = useState<Phase>("idle");
  const [touched, setTouched] = useState(false);
  const openedRef = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const open = useCallback(() => {
    if (openedRef.current) return false;
    openedRef.current = true;
    setTouched(true);
    setPhase("open");
    cbs.current.onOpen();
    timers.current.push(
      window.setTimeout(() => {
        setPhase("done");
        cbs.current.onDone();
      }, Math.min(1200, exitMs)),
    );
    return true;
  }, [exitMs]);

  const isOpened = useCallback(() => openedRef.current, []);
  const touch = useCallback(() => setTouched(true), []);

  return { phase, touched, touch, open, isOpened, later };
}

/* ------------------------------------------------------------------ copy */

export function useCopy(config: CardConfig, locale: EntranceProps["locale"]) {
  const rtl = locale === "ur";
  return {
    rtl,
    dir: (rtl ? "rtl" : "ltr") as "rtl" | "ltr",
    label: tx(config.entrance.tapLabel, locale) || (rtl ? "کھولیں" : "Open"),
    primary: tx(config.people.primary, locale),
    secondary: config.people.secondary ? tx(config.people.secondary, locale) : "",
    initials: config.people.initials,
    /** Joiner between the two names ("&" or the Urdu "و"). */
    amp: rtl ? "و" : "&",
    headline: tx(config.headline, locale),
    monthYear: tx(config.monthYear, locale),
  };
}

/** "Primary & Secondary", or just the primary name. */
export function pair(copy: { primary: string; secondary: string; amp: string }) {
  return copy.secondary ? `${copy.primary} ${copy.amp} ${copy.secondary}` : copy.primary;
}

const q = (font: string) => (/[\s,]/.test(font) && !/^["']/.test(font) ? `"${font}"` : font);

/** Palette and fonts as scoped custom properties. Nothing reads the site theme. */
export function paletteVars(config: CardConfig, locale: EntranceProps["locale"]): CSSProperties {
  const c = config.look.colors;
  const f = config.look.fonts;
  const display = locale === "ur" ? `${q(f.rtl)}, ${q(f.display)}` : q(f.display);
  return {
    "--e-page": c.page,
    "--e-page-deep": c.pageDeep,
    "--e-sand": c.sand,
    "--e-ink": c.ink,
    "--e-ink-soft": c.inkSoft,
    "--e-muted": c.muted,
    "--e-gold": c.gold,
    "--e-gold-soft": c.goldSoft,
    "--e-blush": c.blush,
    "--e-blush-soft": c.blushSoft,
    "--e-blush-deep": c.blushDeep,
    "--e-white": c.white,
    "--e-display": `${display}, "Cormorant Garamond", "Cormorant", Georgia, "Times New Roman", serif`,
    "--e-body": `${q(locale === "ur" ? f.rtl : f.body)}, ${q(f.body)}, system-ui, -apple-system, "Segoe UI", sans-serif`,
  } as CSSProperties;
}

/* ------------------------------------------------------------------ shell */

type ShellProps = {
  props: EntranceProps;
  phase: Phase;
  className: string;
  label: string;
  /** Keyboard completes the gesture. */
  onActivate: () => void;
  rootRef?: Ref<HTMLDivElement>;
  style?: CSSProperties;
  children: ReactNode;
  onPointerDown?: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel?: (e: ReactPointerEvent<HTMLDivElement>) => void;
};

export function Shell({ props, phase, className, label, onActivate, rootRef, style, children, ...pointer }: ShellProps) {
  if (phase === "done") return null;
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      if (!e.repeat) onActivate();
    }
  };
  return (
    <div
      ref={rootRef}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-disabled={phase !== "idle" || undefined}
      data-phase={phase}
      lang={props.locale === "ur" ? "ur" : "en"}
      className={`ent-root ${className}`}
      style={{ ...paletteVars(props.config, props.locale), ...style }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      {...pointer}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------- hint */

export type HintMotion = "part" | "down" | "up" | "hold" | "tap" | "rub" | "pull";

/** Guidance label plus a small looping gesture demo; fades after first touch. */
export function Hint({ show, label, motion, dir }: { show: boolean; label: string; motion: HintMotion; dir: "ltr" | "rtl" }) {
  return (
    <div className={`ent-hint ent-hint--${motion}`} data-show={show} aria-hidden="true">
      <span className="ent-hint__stage">
        {motion === "part" ? (
          <>
            <span className="ent-hint__dot ent-hint__dot--l" />
            <span className="ent-hint__dot ent-hint__dot--r" />
          </>
        ) : (
          <span className="ent-hint__hand">
            <span className="ent-hint__ring" />
            <Pointer size={26} strokeWidth={1.4} absoluteStrokeWidth />
          </span>
        )}
      </span>
      <span className="ent-hint__label" dir={dir}>
        {label}
      </span>
    </div>
  );
}

/* ----------------------------------------------------------- pointer util */

/** Pointer tracking with capture; returns React handlers. */
export function useDrag(h: {
  enabled: () => boolean;
  start?: (e: ReactPointerEvent<HTMLDivElement>) => void;
  /** Number of pointers currently down changed (for two-finger gestures). */
  count?: (n: number) => void;
  move?: (dx: number, dy: number, e: ReactPointerEvent<HTMLDivElement>) => void;
  end?: (dx: number, dy: number, info: { moved: boolean; ms: number; count: number }) => void;
}) {
  const hRef = useRef(h);
  useLayoutEffect(() => {
    hRef.current = h;
  });
  const st = useRef<{ id: number; x: number; y: number; t: number; moved: boolean } | null>(null);
  const pointers = useRef(new Set<number>());

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!hRef.current.enabled()) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.current.add(e.pointerId);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is best-effort */
    }
    if (st.current) {
      hRef.current.count?.(pointers.current.size);
      return;
    }
    st.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    hRef.current.start?.(e);
    hRef.current.count?.(1);
  }, []);

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const s = st.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) > 6) s.moved = true;
    hRef.current.move?.(dx, dy, e);
  }, []);

  const finish = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    const s = st.current;
    if (!s) return;
    if (s.id !== e.pointerId) {
      hRef.current.count?.(Math.max(1, pointers.current.size));
      return;
    }
    st.current = null;
    pointers.current.clear();
    hRef.current.end?.(e.clientX - s.x, e.clientY - s.y, { moved: s.moved, ms: performance.now() - s.t, count: 1 });
  }, []);

  return { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish };
}

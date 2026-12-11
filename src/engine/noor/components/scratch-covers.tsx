"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { ScratchMethod, ScratchShape } from "@/engine/schema";
import { SHAPES, SLEEVE_SHAPES, css, edgePoint, paintCover, paintCrack, samplePoints, shapePath2D, type PaintOptions } from "../scratch";

/*
 * The four ways to uncover the save-the-date: erase (scratch / rub / frost),
 * peel, crack and slide. All take mouse and touch, all finish early and
 * forgivingly, and the parent always offers the instant-reveal button.
 *
 * Coordinates: everything is measured in the surface's layout pixels
 * (offsetWidth/offsetHeight), so the maths stays right when the whole card is
 * CSS-scaled inside an iframe; pointer positions are mapped through the
 * on-screen rect.
 */

export type CoverProps = {
  surfaceRef: RefObject<HTMLDivElement | null>;
  /** Unclipped layer over the surface for effects that fly out (shards). */
  fxRef: RefObject<HTMLDivElement | null>;
  shape: ScratchShape;
  paint: PaintOptions;
  reduced: boolean;
  isRtl: boolean;
  onStart: () => void;
  onEnd: () => void;
  onDone: () => void;
};

type Drag = { down: (x: number, y: number) => void; move: (x: number, y: number) => void; up: () => void };

/** Mouse + touch drag on the surface, in layout pixels. Touch never scrolls the page while on the surface. */
function useSurfaceDrag(surfaceRef: RefObject<HTMLDivElement | null>, handlers: Drag) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    let active = false;
    const local = (clientX: number, clientY: number): [number, number] => {
      const rect = surface.getBoundingClientRect();
      const sx = rect.width > 0 ? surface.offsetWidth / rect.width : 1;
      const sy = rect.height > 0 ? surface.offsetHeight / rect.height : 1;
      return [(clientX - rect.left) * sx, (clientY - rect.top) * sy];
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      const t = e.changedTouches[0];
      if (!t) return;
      active = true;
      ref.current.down(...local(t.clientX, t.clientY));
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!active) return;
      if (e.cancelable) e.preventDefault();
      const t = e.changedTouches[0];
      if (t) ref.current.move(...local(t.clientX, t.clientY));
    };
    const onTouchEnd = () => {
      if (!active) return;
      active = false;
      ref.current.up();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button > 0) return;
      e.preventDefault();
      try {
        surface.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      active = true;
      ref.current.down(...local(e.clientX, e.clientY));
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !active) return;
      ref.current.move(...local(e.clientX, e.clientY));
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !active) return;
      active = false;
      ref.current.up();
    };
    surface.addEventListener("touchstart", onTouchStart, { passive: false });
    surface.addEventListener("touchmove", onTouchMove, { passive: false });
    surface.addEventListener("touchend", onTouchEnd);
    surface.addEventListener("touchcancel", onTouchEnd);
    surface.addEventListener("pointerdown", onPointerDown);
    surface.addEventListener("pointermove", onPointerMove);
    surface.addEventListener("pointerup", onPointerUp);
    surface.addEventListener("pointercancel", onPointerUp);
    surface.addEventListener("lostpointercapture", onPointerUp);
    return () => {
      if (active) ref.current.up();
      surface.removeEventListener("touchstart", onTouchStart);
      surface.removeEventListener("touchmove", onTouchMove);
      surface.removeEventListener("touchend", onTouchEnd);
      surface.removeEventListener("touchcancel", onTouchEnd);
      surface.removeEventListener("pointerdown", onPointerDown);
      surface.removeEventListener("pointermove", onPointerMove);
      surface.removeEventListener("pointerup", onPointerUp);
      surface.removeEventListener("pointercancel", onPointerUp);
      surface.removeEventListener("lostpointercapture", onPointerUp);
    };
  }, [surfaceRef]);
}

const dprOf = () => (typeof window === "undefined" ? 1 : Math.min(2, Math.max(1, window.devicePixelRatio || 1)));

/** Sizes a canvas to its layout box at device resolution; context left scaled to CSS px. */
function fitCanvas(canvas: HTMLCanvasElement) {
  const w = Math.round(canvas.offsetWidth);
  const h = Math.round(canvas.offsetHeight);
  const dpr = dprOf();
  if (w < 2 || h < 2) return null;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h, dpr };
}

/** Repaint when the canvas is resized (and once fonts land), unless the guest has started. */
function useCanvasPaint(canvasRef: RefObject<HTMLCanvasElement | null>, paint: () => void, startedRef: RefObject<boolean>) {
  useEffect(() => {
    paint();
    const canvas = canvasRef.current;
    if (!canvas) return;
    let lastW = canvas.offsetWidth;
    let lastH = canvas.offsetHeight;
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        const w = canvas.offsetWidth;
        const h = canvas.offsetHeight;
        if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2) return;
        lastW = w;
        lastH = h;
        paint();
      });
      observer.observe(canvas);
    }
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive && !startedRef.current) paint();
    });
    return () => {
      alive = false;
      observer?.disconnect();
    };
  }, [canvasRef, paint, startedRef]);
}

/** rAF tween; jumps straight to the end when motion is reduced. */
function tween(from: number, to: number, ms: number, reduced: boolean, onUpdate: (v: number) => void, onEnd?: () => void) {
  if (reduced || ms <= 0) {
    onUpdate(to);
    onEnd?.();
    return () => undefined;
  }
  let raf = 0;
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    onUpdate(from + (to - from) * e);
    if (k < 1) raf = requestAnimationFrame(step);
    else onEnd?.();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

const canvasStyle: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  zIndex: 2,
  pointerEvents: "none",
  touchAction: "none",
};

/* ---------- erase: scratch, rub, frost ---------- */

const ERASE = {
  scratch: { threshold: 0.42, soft: false, radius: 0.1, min: 20 },
  rub: { threshold: 0.4, soft: true, radius: 0.17, min: 28, hard: 0.5 },
  frost: { threshold: 0.4, soft: true, radius: 0.2, min: 32, hard: 0.35 },
} as const;

export function EraseCover(props: CoverProps & { method: Extract<ScratchMethod, "scratch" | "rub" | "frost"> }) {
  const { surfaceRef, shape, paint: paintOpts, method, onStart, onEnd, onDone } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const started = useRef(false);
  const s = useRef({ w: 0, h: 0, dpr: 1, points: [] as [number, number][], last: null as [number, number] | null, travel: 0, done: false, lastSample: 0, drawing: false });
  const cfg = ERASE[method];

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || s.current.done || s.current.drawing) return;
    const fit = fitCanvas(canvas);
    if (!fit) return;
    paintCover(fit.ctx, fit.w, fit.h, paintOpts);
    s.current.w = fit.w;
    s.current.h = fit.h;
    s.current.dpr = fit.dpr;
    s.current.points = samplePoints(shape, fit.w, fit.h, 8);
    started.current = false;
    s.current.travel = 0;
  }, [paintOpts, shape]);
  useCanvasPaint(canvasRef, paint, started);

  const finish = useCallback(() => {
    if (s.current.done) return;
    s.current.done = true;
    onDone();
  }, [onDone]);

  const sample = useCallback(() => {
    const canvas = canvasRef.current;
    const st = s.current;
    if (!canvas || st.done || !st.points.length) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    try {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let clear = 0;
      for (const [x, y] of st.points) {
        const px = Math.min(canvas.width - 1, Math.round(x * st.dpr));
        const py = Math.min(canvas.height - 1, Math.round(y * st.dpr));
        if (data[(py * canvas.width + px) * 4 + 3] < 128) clear++;
      }
      if (clear / st.points.length >= cfg.threshold) finish();
    } catch {
      // ignore
    }
  }, [cfg.threshold, finish]);

  const erase = useCallback(
    (x: number, y: number) => {
      const canvas = canvasRef.current;
      const st = s.current;
      if (!canvas || st.done) return;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      const m = Math.min(st.w, st.h);
      const r = Math.max(cfg.min, m * cfg.radius);
      ctx.save();
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      ctx.globalCompositeOperation = "destination-out";
      const prev = st.last;
      if (!cfg.soft) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = r * 2;
        ctx.beginPath();
        if (prev) {
          ctx.moveTo(prev[0], prev[1]);
          ctx.lineTo(x, y);
          ctx.stroke();
        } else {
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const dab = (dx: number, dy: number) => {
          const g = ctx.createRadialGradient(dx, dy, 0, dx, dy, r);
          g.addColorStop(0, "rgba(0,0,0,0.95)");
          g.addColorStop("hard" in cfg ? cfg.hard : 0.5, "rgba(0,0,0,0.85)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(dx, dy, r, 0, Math.PI * 2);
          ctx.fill();
        };
        if (prev) {
          const dist = Math.hypot(x - prev[0], y - prev[1]);
          const n = Math.max(1, Math.ceil(dist / (r * 0.3)));
          for (let i = 1; i <= n; i++) dab(prev[0] + ((x - prev[0]) * i) / n, prev[1] + ((y - prev[1]) * i) / n);
        } else dab(x, y);
      }
      ctx.restore();
      if (prev) st.travel += Math.hypot(x - prev[0], y - prev[1]);
      st.last = [x, y];
      // Long, generous rubbing always finishes, however it was spread.
      if (st.travel > Math.max(st.w, st.h) * 7) finish();
      const now = performance.now();
      if (now - st.lastSample > 140) {
        st.lastSample = now;
        sample();
      }
    },
    [cfg, finish, sample],
  );

  useSurfaceDrag(surfaceRef, {
    down: (x, y) => {
      if (s.current.done) return;
      started.current = true;
      s.current.drawing = true;
      s.current.last = null;
      onStart();
      erase(x, y);
    },
    move: (x, y) => {
      if (s.current.drawing) erase(x, y);
    },
    up: () => {
      if (!s.current.drawing) return;
      s.current.drawing = false;
      s.current.last = null;
      sample();
      if (!s.current.done) onEnd();
    },
  });

  return <canvas ref={canvasRef} style={canvasStyle} />;
}

/* ---------- peel ---------- */

export function PeelCover(props: CoverProps) {
  const { surfaceRef, shape, paint: paintOpts, reduced, isRtl, onStart, onEnd, onDone } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const started = useRef(false);
  const s = useRef({
    w: 0,
    h: 0,
    dpr: 1,
    tex: null as HTMLCanvasElement | null,
    outline: null as Path2D | null,
    corner: [0, 0] as [number, number],
    rest: [0, 0] as [number, number],
    p: [0, 0] as [number, number],
    start: null as null | { x: number; y: number; t: number; moved: number },
    done: false,
    cancel: null as null | (() => void),
  });
  const [hintAt, setHintAt] = useState<[number, number] | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const st = s.current;
    if (!canvas || !st.tex) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const d = st.dpr;
    const W = canvas.width;
    const H = canvas.height;
    const C = [st.corner[0] * d, st.corner[1] * d];
    const P = [st.p[0] * d, st.p[1] * d];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const vx = P[0] - C[0];
    const vy = P[1] - C[1];
    const len = Math.hypot(vx, vy);
    if (len < 0.5) {
      ctx.drawImage(st.tex, 0, 0);
      return;
    }
    const nx = vx / len;
    const ny = vy / len;
    const Mx = (C[0] + P[0]) / 2;
    const My = (C[1] + P[1]) / 2;
    const big = (W + H) * 4;
    const half = (sign: 1 | -1) => {
      ctx.beginPath();
      ctx.moveTo(Mx - ny * big, My + nx * big);
      ctx.lineTo(Mx + ny * big, My - nx * big);
      ctx.lineTo(Mx + ny * big + sign * nx * big, My - nx * big + sign * ny * big);
      ctx.lineTo(Mx - ny * big + sign * nx * big, My + nx * big + sign * ny * big);
      ctx.closePath();
    };
    // the sticker that is still down
    ctx.save();
    half(1);
    ctx.clip();
    ctx.drawImage(st.tex, 0, 0);
    // soft shadow along the fold
    const sg = ctx.createLinearGradient(Mx, My, Mx + nx * 22 * d, My + ny * 22 * d);
    sg.addColorStop(0, "rgba(0,0,0,0.3)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // the lifted flap: removed part mirrored across the fold, showing the sticker's back
    const k = Mx * nx + My * ny;
    ctx.save();
    ctx.setTransform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * k * nx, 2 * k * ny);
    // Only the part of the sticker inside the outline folds over.
    ctx.clip(st.outline ?? new Path2D(`M0,0 H${W} V${H} H0 Z`));
    half(-1);
    ctx.clip();
    const foil = paintOpts.palette.foil;
    const back = ctx.createLinearGradient(Mx, My, C[0], C[1]);
    back.addColorStop(0, css({ r: 255, g: 255, b: 255, a: 1 }, 0.98));
    back.addColorStop(0.35, css({ r: (foil.r + 255 * 3) / 4, g: (foil.g + 255 * 3) / 4, b: (foil.b + 255 * 3) / 4, a: 1 }));
    back.addColorStop(1, css({ r: (foil.r + 255) / 2, g: (foil.g + 255) / 2, b: (foil.b + 255) / 2, a: 1 }));
    ctx.fillStyle = back;
    ctx.fillRect(-W, -H, W * 3, H * 3);
    ctx.restore();
    // crisp fold line
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = d;
    ctx.beginPath();
    ctx.moveTo(Mx - ny * big, My + nx * big);
    ctx.lineTo(Mx + ny * big, My - nx * big);
    ctx.stroke();
    ctx.restore();
  }, [paintOpts.palette.foil]);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const st = s.current;
    if (!canvas || st.done || st.start) return;
    const fit = fitCanvas(canvas);
    if (!fit) return;
    const tex = document.createElement("canvas");
    tex.width = canvas.width;
    tex.height = canvas.height;
    const tctx = tex.getContext("2d");
    if (!tctx) return;
    tctx.setTransform(fit.dpr, 0, 0, fit.dpr, 0, 0);
    paintCover(tctx, fit.w, fit.h, paintOpts);
    st.tex = tex;
    st.outline = shapePath2D(shape, canvas.width, canvas.height);
    st.w = fit.w;
    st.h = fit.h;
    st.dpr = fit.dpr;
    const dir = isRtl ? -1 : 1;
    const from = SHAPES[shape].peelFrom ?? [fit.w, fit.h];
    const [ex, ey] = edgePoint(shape, fit.w, fit.h, dir * from[0], from[1]);
    // Nudge the corner just outside the outline so the flap starts at the edge.
    const ux = (ex - fit.w / 2) / (Math.hypot(ex - fit.w / 2, ey - fit.h / 2) || 1);
    const uy = (ey - fit.h / 2) / (Math.hypot(ex - fit.w / 2, ey - fit.h / 2) || 1);
    st.corner = [ex + ux * 3, ey + uy * 3];
    const curl = Math.min(fit.w, fit.h) * 0.12;
    st.rest = [st.corner[0] - ux * curl, st.corner[1] - uy * curl];
    st.p = [...st.rest];
    setHintAt([(st.rest[0] / fit.w) * 100, (st.rest[1] / fit.h) * 100]);
    draw();
  }, [draw, isRtl, paintOpts, shape]);
  useCanvasPaint(canvasRef, paint, started);

  useEffect(() => () => s.current.cancel?.(), []);

  const animateTo = useCallback(
    (target: [number, number], ms: number, then?: () => void) => {
      const st = s.current;
      st.cancel?.();
      const from: [number, number] = [...st.p];
      st.cancel = tween(
        0,
        1,
        ms,
        reduced,
        (k) => {
          st.p = [from[0] + (target[0] - from[0]) * k, from[1] + (target[1] - from[1]) * k];
          draw();
        },
        then,
      );
    },
    [draw, reduced],
  );

  const peelAway = useCallback(() => {
    const st = s.current;
    if (st.done) return;
    st.done = true;
    const ux = st.rest[0] - st.corner[0];
    const uy = st.rest[1] - st.corner[1];
    const l = Math.hypot(ux, uy) || 1;
    const far = Math.hypot(st.w, st.h) * 2.2;
    animateTo([st.corner[0] + (ux / l) * far, st.corner[1] + (uy / l) * far], 520, onDone);
  }, [animateTo, onDone]);

  useSurfaceDrag(surfaceRef, {
    down: (x, y) => {
      const st = s.current;
      if (st.done) return;
      st.cancel?.();
      started.current = true;
      st.start = { x, y, t: performance.now(), moved: 0 };
      setHintAt(null);
      onStart();
    },
    move: (x, y) => {
      const st = s.current;
      if (!st.start || st.done) return;
      const dx = x - st.start.x;
      const dy = y - st.start.y;
      st.start.moved = Math.max(st.start.moved, Math.hypot(dx, dy));
      // The corner follows the finger; it can only travel inwards.
      const ux = st.rest[0] - st.corner[0];
      const uy = st.rest[1] - st.corner[1];
      const ul = Math.hypot(ux, uy) || 1;
      let px = st.rest[0] + dx;
      let py = st.rest[1] + dy;
      if ((px - st.corner[0]) * (ux / ul) + (py - st.corner[1]) * (uy / ul) < ul) [px, py] = st.rest;
      st.p = [px, py];
      draw();
      const progress = Math.hypot(px - st.corner[0], py - st.corner[1]) / Math.hypot(st.w, st.h);
      if (progress > 0.42) peelAway();
    },
    up: () => {
      const st = s.current;
      if (!st.start) return;
      const { moved, t } = st.start;
      st.start = null;
      if (st.done) return;
      // A tap (or a short press) peels it for you.
      if (moved < 10 && performance.now() - t < 600) {
        peelAway();
        return;
      }
      animateTo(st.rest, 220);
      onEnd();
    },
  });

  return (
    <>
      <canvas ref={canvasRef} style={canvasStyle} />
      {hintAt ? (
        <div
          aria-hidden
          className="nc-peel-hint"
          style={{
            left: `${hintAt[0]}%`,
            top: `${hintAt[1]}%`,
            transform: `translate(-50%, -50%) scaleX(${isRtl ? -1 : 1})`,
          }}
        >
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
            <circle cx="17" cy="17" r="15" fill="rgba(255,255,255,0.92)" stroke="rgba(0,0,0,0.18)" />
            <path d="M22 22 C16 22 12 18 12 12" stroke="#2a2a2a" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M9 15 L12 11.5 L15.2 15" stroke="#2a2a2a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      ) : null}
    </>
  );
}

/* ---------- crack ---------- */

const CRACK_TAPS = 3;

export function CrackCover(props: CoverProps) {
  const { surfaceRef, fxRef, shape, paint: paintOpts, reduced, onStart, onEnd, onDone } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const started = useRef(false);
  const s = useRef({ w: 0, h: 0, dpr: 1, taps: 0, done: false, down: null as null | { x: number; y: number; travel: number; lx: number; ly: number } });
  const [taps, setTaps] = useState(0);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || s.current.done || s.current.taps > 0) return;
    const fit = fitCanvas(canvas);
    if (!fit) return;
    paintCover(fit.ctx, fit.w, fit.h, paintOpts);
    s.current.w = fit.w;
    s.current.h = fit.h;
    s.current.dpr = fit.dpr;
  }, [paintOpts]);
  useCanvasPaint(canvasRef, paint, started);

  const shatter = useCallback(
    (ox: number, oy: number) => {
      const st = s.current;
      const canvas = canvasRef.current;
      const fx = fxRef.current;
      if (st.done) return;
      st.done = true;
      if (!canvas || !fx || reduced) {
        onDone();
        return;
      }
      const { w, h, dpr } = st;
      // Cut the cover to the outline so shards carry only the visible seal.
      const cut = document.createElement("canvas");
      cut.width = canvas.width;
      cut.height = canvas.height;
      const cctx = cut.getContext("2d");
      if (!cctx) {
        onDone();
        return;
      }
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cctx.clip(shapePath2D(shape, w, h));
      cctx.drawImage(canvas, 0, 0, w, h);
      const url = cut.toDataURL("image/png");
      const pieces = 9;
      const angles: number[] = [];
      for (let i = 0; i < pieces; i++) angles.push(((i + 0.2 + Math.random() * 0.6) / pieces) * Math.PI * 2);
      const R = Math.hypot(w, h);
      const inner = Math.min(w, h) * (0.16 + Math.random() * 0.06);
      const pct = (x: number, y: number) => `${((x / w) * 100).toFixed(2)}% ${((y / h) * 100).toFixed(2)}%`;
      const at = (a: number, r: number): [number, number] => [ox + Math.cos(a) * r, oy + Math.sin(a) * r];
      const shards: { poly: string; a: number; inner: boolean }[] = [];
      for (let i = 0; i < pieces; i++) {
        const a0 = angles[i];
        const a1 = angles[(i + 1) % pieces] + (i === pieces - 1 ? Math.PI * 2 : 0);
        const mid = (a0 + a1) / 2;
        const ri = inner * (0.8 + Math.random() * 0.4);
        shards.push({ poly: [pct(ox, oy), pct(...at(a0, ri)), pct(...at(mid, ri * 1.1)), pct(...at(a1, ri))].join(", "), a: mid, inner: true });
        shards.push({
          poly: [pct(...at(a0, ri)), pct(...at(a0, R)), pct(...at(a1, R)), pct(...at(a1, ri)), pct(...at(mid, ri * 1.1))].join(", "),
          a: mid,
          inner: false,
        });
      }
      for (const sh of shards) {
        const el = document.createElement("div");
        el.style.cssText = `position:absolute;inset:0;background:url(${url}) 0 0/100% 100% no-repeat;clip-path:polygon(${sh.poly});-webkit-clip-path:polygon(${sh.poly});will-change:transform,opacity;pointer-events:none;`;
        fx.appendChild(el);
        const dist = (sh.inner ? 40 : 90) + Math.random() * 70;
        const tx = Math.cos(sh.a) * dist;
        const ty = Math.sin(sh.a) * dist;
        const rot = (Math.random() - 0.5) * 70;
        const anim = el.animate(
          [
            { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
            { transform: `translate(${tx * 0.6}px, ${ty * 0.6 - 10}px) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(${tx}px, ${ty + 160}px) rotate(${rot}deg)`, opacity: 0 },
          ],
          { duration: 820 + Math.random() * 260, easing: "cubic-bezier(.25,.6,.45,1)", fill: "forwards" },
        );
        anim.onfinish = () => el.remove();
        window.setTimeout(() => el.remove(), 1600);
      }
      onDone();
    },
    [fxRef, onDone, reduced, shape],
  );

  const hit = useCallback(
    (x: number, y: number) => {
      const st = s.current;
      const canvas = canvasRef.current;
      if (st.done || !canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      st.taps += 1;
      setTaps(st.taps);
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      paintCrack(ctx, x, y, Math.min(st.w, st.h) * (0.34 + st.taps * 0.08), st.taps * 977 + Math.round(x * 3 + y));
      if (!reduced) {
        canvas.animate(
          [
            { transform: "translate(0,0)" },
            { transform: "translate(-2.5px,1px) rotate(-0.6deg)" },
            { transform: "translate(2px,-1px) rotate(0.5deg)" },
            { transform: "translate(0,0)" },
          ],
          { duration: 170, easing: "ease-out" },
        );
      }
      if (st.taps >= CRACK_TAPS) window.setTimeout(() => shatter(x, y), reduced ? 0 : 140);
    },
    [reduced, shatter],
  );

  useSurfaceDrag(surfaceRef, {
    down: (x, y) => {
      if (s.current.done) return;
      started.current = true;
      onStart();
      s.current.down = { x, y, travel: 0, lx: x, ly: y };
      hit(x, y);
    },
    move: (x, y) => {
      const d = s.current.down;
      if (!d || s.current.done) return;
      d.travel += Math.hypot(x - d.lx, y - d.ly);
      d.lx = x;
      d.ly = y;
      // Dragging across the seal cracks it too.
      if (d.travel > 70) {
        d.travel = 0;
        hit(x, y);
      }
    },
    up: () => {
      if (!s.current.down) return;
      s.current.down = null;
      if (!s.current.done) onEnd();
    },
  });

  const spec = SHAPES[shape];
  const ringY = spec.round ? 44 : shape === "envelope" ? 50 : 50;
  return (
    <>
      <canvas ref={canvasRef} style={canvasStyle} />
      {taps === 0 ? (
        <div aria-hidden className="nc-tap-ring" style={{ top: `${ringY}%` }}>
          <i />
          <i />
        </div>
      ) : null}
    </>
  );
}

/* ---------- slide ---------- */

export function SlideCover(props: CoverProps & { label: string }) {
  const { surfaceRef, shape, paint: paintOpts, reduced, isRtl, onStart, onEnd, onDone, label } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const started = useRef(false);
  const [url, setUrl] = useState<string | null>(null);
  const aRef = useRef<HTMLDivElement | null>(null);
  const bRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const s = useRef({ p: 0, w: 0, start: null as null | { x: number; t: number; moved: number; p0: number }, done: false, cancel: null as null | (() => void) });
  const sleeve = SLEEVE_SHAPES.includes(shape);
  const sign = isRtl ? -1 : 1;
  const spec = SHAPES[shape];
  const trackY = Math.min(spec.labelY + 0.25, 0.8);
  const paintNoLabel = useMemo(() => ({ ...paintOpts, noLabel: true }), [paintOpts]);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || s.current.done) return;
    const fit = fitCanvas(canvas);
    if (!fit) return;
    paintCover(fit.ctx, fit.w, fit.h, paintNoLabel);
    s.current.w = fit.w;
    try {
      setUrl(canvas.toDataURL("image/png"));
    } catch {
      setUrl(null);
    }
  }, [paintNoLabel]);
  useCanvasPaint(canvasRef, paint, started);

  const apply = useCallback(
    (p: number) => {
      s.current.p = p;
      const a = aRef.current;
      const b = bRef.current;
      if (sleeve) {
        if (a) a.style.transform = `translateX(${sign * p * 104}%)`;
      } else {
        if (a) a.style.transform = `translateX(${-p * 101}%)`;
        if (b) b.style.transform = `translateX(${p * 101}%)`;
      }
      const track = trackRef.current;
      const knob = knobRef.current;
      if (track) track.style.opacity = String(Math.max(0, 1 - p * 2.2));
      if (track && knob) {
        const travel = track.offsetWidth - knob.offsetWidth - 8;
        knob.style.transform = `translateX(${sign * Math.min(1, p / 0.45) * travel}px)`;
      }
    },
    [sign, sleeve],
  );

  useEffect(() => () => s.current.cancel?.(), []);

  const open = useCallback(() => {
    const st = s.current;
    if (st.done) return;
    st.done = true;
    st.cancel?.();
    st.cancel = tween(st.p, 1, 520, reduced, apply, onDone);
  }, [apply, onDone, reduced]);

  useSurfaceDrag(surfaceRef, {
    down: (x) => {
      const st = s.current;
      if (st.done) return;
      st.cancel?.();
      started.current = true;
      st.start = { x, t: performance.now(), moved: 0, p0: st.p };
      onStart();
    },
    move: (x) => {
      const st = s.current;
      if (!st.start || st.done) return;
      const dx = (x - st.start.x) * sign;
      st.start.moved = Math.max(st.start.moved, Math.abs(x - st.start.x));
      const p = Math.max(0, Math.min(1, st.start.p0 + dx / Math.max(80, st.w * 0.62)));
      apply(p);
      if (p >= 0.45) open();
    },
    up: () => {
      const st = s.current;
      if (!st.start) return;
      const { moved, t } = st.start;
      st.start = null;
      if (st.done) return;
      if (moved < 10 && performance.now() - t < 600) {
        open();
        return;
      }
      st.cancel = tween(st.p, 0, 240, reduced, apply);
      onEnd();
    },
  });

  const bg = url ? `url(${url})` : css(paintOpts.palette.foil);
  const door = (side: "a" | "b"): React.CSSProperties => ({
    position: "absolute",
    top: 0,
    bottom: 0,
    left: side === "a" ? 0 : "50%",
    width: "50%",
    backgroundImage: bg,
    backgroundSize: "200% 100%",
    backgroundPosition: side === "a" ? "0 0" : "100% 0",
    boxShadow: side === "a" ? "inset -10px 0 12px -10px rgba(0,0,0,0.45)" : "inset 10px 0 12px -10px rgba(0,0,0,0.45)",
    willChange: "transform",
  });

  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none" }}>
      <canvas ref={canvasRef} style={{ ...canvasStyle, visibility: url ? "hidden" : "visible" }} />
      {url ? (
        sleeve ? (
          <div ref={aRef} style={{ position: "absolute", inset: 0, backgroundImage: bg, backgroundSize: "100% 100%", willChange: "transform" }} />
        ) : (
          <>
            <div ref={aRef} style={door("a")}>
              <span className="nc-door-handle" style={{ right: 6 }} />
            </div>
            <div ref={bRef} style={door("b")}>
              <span className="nc-door-handle" style={{ left: 6 }} />
            </div>
          </>
        )
      ) : null}
      <div ref={trackRef} className={`nc-slide-track${isRtl ? " is-rtl" : ""}`} style={{ top: `${trackY * 100}%` }}>
        <span className="nc-slide-label">{label}</span>
        <div ref={knobRef} className="nc-slide-knob" style={{ background: css(paintOpts.palette.foil) }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: isRtl ? "scaleX(-1)" : undefined }}>
            <path d="M5 3 L10 8 L5 13" stroke="#1d1d1d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}

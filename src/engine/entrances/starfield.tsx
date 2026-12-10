"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import type { EntranceProps } from "./types";
import { Hint, Shell, seeded, useCopy, useEntranceCore } from "./shared";

type RGB = [number, number, number];

/** Parses #rgb, #rrggbb, #rrggbbaa and rgb()/rgba(); falls back to `fb`. */
function parseColor(input: string, fb: RGB): RGB {
  const s = input.trim();
  const hex = /^#([0-9a-f]{3,8})$/i.exec(s);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join("");
    if (h.length >= 6) return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return fb;
}
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(",")},${a})`;

const STARS = (() => {
  const r = seeded(3131);
  return Array.from({ length: 260 }, () => ({ x: r(), y: r(), s: r(), a: 0.35 + r() * 0.65, warm: r() < 0.25 }));
})();
const GLINTS = (() => {
  const r = seeded(77);
  return Array.from({ length: 9 }, () => ({ x: 8 + r() * 84, y: 6 + r() * 70, d: r() * 3, s: 0.6 + r() * 0.7 }));
})();

const CELL = 14;
const BRUSH = 30;
const GOAL = 0.55;

/** A night sky over the card; rub to wipe it away. Opens at ~55 % cleared. */
export function StarfieldEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1200);
  const copy = useCopy(props.config, props.locale);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<{ cols: number; rows: number; hit: Uint8Array; count: number }>({ cols: 0, rows: 0, hit: new Uint8Array(0), count: 0 });
  const last = useRef<{ id: number; x: number; y: number } | null>(null);
  const openRef = useRef(core.open);
  const colors = props.config.look.colors;

  useEffect(() => {
    openRef.current = core.open;
  });

  // Paint the sky (and repaint on resize, which resets the scratch).
  useEffect(() => {
    const cv = canvas.current;
    const host = root.current;
    if (!cv || !host) return;
    const deep = parseColor(colors.blushDeep, [40, 30, 60]);
    const black: RGB = [6, 6, 14];
    const top = mix(deep, black, 0.78);
    const bottom = mix(deep, black, 0.45);
    const gold = parseColor(colors.goldSoft, [230, 200, 140]);
    const white: RGB = [255, 255, 255];

    const paint = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, css(top));
      sky.addColorStop(1, css(bottom));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // milky band
      ctx.save();
      ctx.translate(w * 0.5, h * 0.42);
      ctx.rotate(-0.55);
      const band = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.9);
      band.addColorStop(0, css(mix(deep, white, 0.35), 0.2));
      band.addColorStop(1, css(mix(deep, white, 0.35), 0));
      ctx.scale(1, 0.22);
      ctx.fillStyle = band;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const s of STARS) {
        const r = s.s < 0.85 ? 0.4 + s.s * 0.7 : 1.1 + (s.s - 0.85) * 6;
        ctx.fillStyle = css(s.warm ? mix(gold, white, 0.4) : white, s.a);
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, r, 0, Math.PI * 2);
        ctx.fill();
        if (r > 1.3) {
          const g = ctx.createRadialGradient(s.x * w, s.y * h, 0, s.x * w, s.y * h, r * 5);
          g.addColorStop(0, css(white, 0.25));
          g.addColorStop(1, css(white, 0));
          ctx.fillStyle = g;
          ctx.fillRect(s.x * w - r * 5, s.y * h - r * 5, r * 10, r * 10);
        }
      }

      // crescent moon
      const mx = w * 0.78;
      const my = h * 0.13;
      const mr = 18;
      const halo = ctx.createRadialGradient(mx, my, mr, mx, my, mr * 4);
      halo.addColorStop(0, css(gold, 0.18));
      halo.addColorStop(1, css(gold, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.moveTo(mx + 8 + mr * 0.9, my - 5);
      ctx.arc(mx + 8, my - 5, mr * 0.9, 0, Math.PI * 2);
      ctx.clip("evenodd");
      ctx.fillStyle = css(mix(gold, white, 0.35));
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);
      grid.current = { cols, rows, hit: new Uint8Array(cols * rows), count: 0 };
    };

    paint();
    const ro = new ResizeObserver(() => paint());
    ro.observe(host);
    return () => ro.disconnect();
  }, [colors.blushDeep, colors.goldSoft]);

  const scratchTo = (x: number, y: number, fromX: number, fromY: number) => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = BRUSH * 2.5;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.lineWidth = BRUSH * 2;
    ctx.stroke();

    // coverage on a coarse grid (no pixel readback)
    const g = grid.current;
    const dist = Math.hypot(x - fromX, y - fromY);
    const steps = Math.max(1, Math.ceil(dist / (CELL / 2)));
    const rc = Math.ceil(BRUSH / CELL);
    for (let i = 0; i <= steps; i++) {
      const px = fromX + ((x - fromX) * i) / steps;
      const py = fromY + ((y - fromY) * i) / steps;
      const cx = Math.floor(px / CELL);
      const cy = Math.floor(py / CELL);
      for (let dy = -rc; dy <= rc; dy++) {
        for (let dx = -rc; dx <= rc; dx++) {
          const gx = cx + dx;
          const gy = cy + dy;
          if (gx < 0 || gy < 0 || gx >= g.cols || gy >= g.rows) continue;
          const ccx = (gx + 0.5) * CELL - px;
          const ccy = (gy + 0.5) * CELL - py;
          if (ccx * ccx + ccy * ccy > BRUSH * BRUSH) continue;
          const k = gy * g.cols + gx;
          if (!g.hit[k]) {
            g.hit[k] = 1;
            g.count++;
          }
        }
      }
    }
    const frac = g.count / Math.max(1, g.hit.length);
    root.current?.style.setProperty("--p", Math.min(1, frac / GOAL).toFixed(3));
    if (frac >= GOAL) openRef.current();
  };

  const local = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // account for CSS scaling of the frame (e.g. a scaled phone mockup)
    const sx = r.width ? e.currentTarget.clientWidth / r.width : 1;
    const sy = r.height ? e.currentTarget.clientHeight / r.height : 1;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (core.isOpened()) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    core.touch();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* best-effort */
    }
    const p = local(e);
    last.current = { id: e.pointerId, ...p };
    scratchTo(p.x, p.y, p.x, p.y);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const l = last.current;
    if (!l || l.id !== e.pointerId || core.isOpened()) return;
    const p = local(e);
    scratchTo(p.x, p.y, l.x, l.y);
    last.current = { id: e.pointerId, ...p };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (last.current?.id === e.pointerId) last.current = null;
  };

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-star ent-fades"
      label={copy.label}
      onActivate={() => core.open()}
      rootRef={root}
      style={{ "--exit-delay": "980ms", "--exit-dur": "220ms" } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="ent-star-reveal" dir={copy.dir}>
        <span className="ent-star-kicker">{copy.headline}</span>
        <span className="ent-display ent-star-name">{copy.primary}</span>
        {copy.secondary ? (
          <>
            <span className="ent-display ent-star-amp">{copy.amp}</span>
            <span className="ent-display ent-star-name">{copy.secondary}</span>
          </>
        ) : null}
        <span className="ent-star-date">{copy.monthYear}</span>
      </div>
      <canvas ref={canvas} className="ent-star-canvas" aria-hidden="true" />
      <div className="ent-star-glints" aria-hidden="true">
        {GLINTS.map((g, i) => (
          <svg
            key={i}
            viewBox="-10 -10 20 20"
            style={{ left: `${g.x}%`, top: `${g.y}%`, animationDelay: `${-g.d}s`, "--s": g.s } as CSSProperties}
          >
            <path d="M0 -10Q1 -1 10 0Q1 1 0 10Q-1 1 -10 0Q-1 -1 0 -10Z" />
          </svg>
        ))}
      </div>
      <Hint show={!core.touched} label={copy.label} motion="rub" dir={copy.dir} />
    </Shell>
  );
}

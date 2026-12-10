"use client";

import { useEffect, useMemo, useRef } from "react";
import { frame, mix, parseHex, SceneRoot, sceneColors, seeded, vars } from "./shared";
import type { SceneProps } from "./types";

/*
 * Jashn — neon fireworks over a stylised city skyline, on one <canvas>.
 * Opening: a choreographed volley that builds to a three-shell finale, then a
 * relaxed random show. Hero: sparse, small, high bursts kept to the edges.
 * Event: a steady, smaller show. Particles are capped, the canvas is
 * devicePixelRatio aware (max 2×), and the loop stops when paused or hidden.
 */

type RGB = [number, number, number];
type Particle = { x: number; y: number; px: number; py: number; vx: number; vy: number; life: number; max: number; c: RGB; w: number; drag: number; g: number; flicker: boolean };
type Rocket = { x: number; y: number; vy: number; ty: number; c: RGB[]; kind: Kind; scale: number };
type Flash = { x: number; y: number; life: number; r: number; c: RGB };
type Kind = "peony" | "ring" | "willow" | "crackle";

const rgb = (hex: string, fb: RGB): RGB => parseHex(hex) ?? fb;

function Skyline({ w, h, near, far, lit, seed, k = 1 }: { w: number; h: number; near: string; far: string; lit: string; seed: number; k?: number }) {
  const g = useMemo(() => {
    const rnd = seeded(seed);
    const ground = h;
    const farB: string[] = [];
    let x = -6;
    while (x < w + 6) {
      const bw = (18 + rnd() * 30) * (k < 1 ? 0.75 : 1);
      const bh = h * k * (0.08 + rnd() * 0.1);
      farB.push(`M${x.toFixed(1)} ${ground} V${(ground - bh).toFixed(1)} H${(x + bw).toFixed(1)} V${ground} Z`);
      x += bw - 2;
    }
    const nearB: string[] = [];
    const windows: { s: number; x: number; y: number; p: number; i: number }[] = [];
    x = -4;
    let n = 0;
    while (x < w + 4) {
      const bw = (22 + rnd() * 34) * (k < 1 ? 0.75 : 1);
      const tall = rnd() < 0.18;
      const bh = h * k * (tall ? 0.2 + rnd() * 0.08 : 0.06 + rnd() * 0.09);
      const top = ground - bh;
      let d = `M${x.toFixed(1)} ${ground} V${top.toFixed(1)}`;
      const style = n % 5;
      if (style === 1) {
        // dome with a finial
        const cx = x + bw / 2;
        const r = bw * 0.42;
        d += ` H${(cx - r).toFixed(1)} A${r.toFixed(1)} ${(r * 1.05).toFixed(1)} 0 0 1 ${(cx + r).toFixed(1)} ${top.toFixed(1)} H${(x + bw).toFixed(1)}`;
        nearB.push(`M${(cx - 0.8).toFixed(1)} ${(top - r * 1.05 + 1).toFixed(1)} v${(-r * 0.5).toFixed(1)} h1.6 v${(r * 0.5).toFixed(1)} Z`);
      } else if (style === 3 && tall) {
        // tower with a spire
        const cx = x + bw / 2;
        d += ` H${(cx - 4).toFixed(1)} L${cx.toFixed(1)} ${(top - bh * 0.25).toFixed(1)} L${(cx + 4).toFixed(1)} ${top.toFixed(1)} H${(x + bw).toFixed(1)}`;
      } else if (style === 4) {
        // minaret beside a low block
        const mx = x + bw - 7;
        d += ` H${(mx - 1).toFixed(1)} V${(top - bh * 0.9).toFixed(1)} L${(mx + 2.5).toFixed(1)} ${(top - bh * 0.9 - 9).toFixed(1)} L${(mx + 6).toFixed(1)} ${(top - bh * 0.9).toFixed(1)} V${top.toFixed(1)} H${(x + bw).toFixed(1)}`;
      } else if (style === 2) {
        // stepped roof
        d += ` H${(x + bw * 0.3).toFixed(1)} V${(top - 8).toFixed(1)} H${(x + bw * 0.7).toFixed(1)} V${top.toFixed(1)} H${(x + bw).toFixed(1)}`;
      } else {
        d += ` H${(x + bw).toFixed(1)}`;
      }
      d += ` V${ground} Z`;
      nearB.push(d);
      for (let wy = top + 8 * k; wy < ground - 6 * k; wy += 9 * k) {
        for (let wx = x + 5 * k; wx < x + bw - 6 * k; wx += 8 * k) {
          if (rnd() < 0.16) windows.push({ s: k, x: wx, y: wy, p: 3 + rnd() * 6, i: rnd() * 6 });
        }
      }
      x += bw + rnd() * 3;
      n++;
    }
    return { farB, nearB, windows };
  }, [w, h, seed, k]);
  return (
    <svg className="scn-layer" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMax slice">
      <path d={g.farB.join(" ")} fill={far} />
      <path d={g.nearB.join(" ")} fill={near} />
      {g.windows.map((win, i) => (
        <rect
          key={i}
          x={win.x.toFixed(1)}
          y={win.y.toFixed(1)}
          width={3 * win.s}
          height={4 * win.s}
          fill={lit}
          className="scn-fw-window"
          style={vars({ "--p": `${win.p}s`, "--i": `${win.i}s`, "--lo": 0.35 })}
        />
      ))}
    </svg>
  );
}

export default function Fireworks({ config, slot, eventIndex = 0, playing, reducedMotion }: SceneProps) {
  const c = sceneColors(config);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  const startRef = useRef<() => void>(() => {});
  const { w, h } = frame(slot);

  const palette = useMemo<RGB[]>(
    () => [
      rgb(c.gold, [255, 201, 74]),
      rgb(c.blush, [255, 79, 163]),
      rgb(c.goldSoft, [255, 226, 154]),
      rgb(mix(c.gold, c.blush, 0.5), [255, 140, 120]),
      rgb(c.blushDeep, [180, 103, 224]),
    ],
    [c.gold, c.blush, c.goldSoft, c.blushDeep],
  );

  useEffect(() => {
    playingRef.current = playing;
    if (playing) startRef.current();
  }, [playing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 0;
    let H = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) drawStill();
    };

    const rnd = seeded(97 + eventIndex);
    const unit = () => Math.min(1.25, W / 390); // scale bursts to the window width
    const small = slot !== "opening";
    const cap = Math.round((slot === "opening" ? 460 : 240) * (W < 500 ? 0.8 : 1));
    const alphaK = slot === "hero" ? 0.6 : 1;

    const particles: Particle[] = [];
    const rockets: Rocket[] = [];
    const flashes: Flash[] = [];

    const pick = () => palette[Math.floor(rnd() * palette.length)];

    const launch = (fx: number, fy: number, kind: Kind, scale = 1, colours?: RGB[]) => {
      rockets.push({
        x: fx * W,
        y: H + 4,
        vy: -(H * 0.9 + rnd() * H * 0.2),
        ty: fy * H,
        c: colours ?? [pick(), pick()],
        kind,
        scale,
      });
    };

    const burst = (x: number, y: number, kind: Kind, cols: RGB[], scale: number) => {
      const u = unit() * scale * (small ? 0.8 : 1);
      const room = cap - particles.length;
      if (room < 12) return;
      const n = Math.min(room, kind === "ring" ? 46 : kind === "willow" ? 60 : kind === "crackle" ? 40 : 84);
      flashes.push({ x, y, life: 0, r: 60 * u, c: cols[0] });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rnd() * 0.08;
        let sp: number;
        if (kind === "ring") sp = 185 * u;
        else if (kind === "willow") sp = (60 + rnd() * 90) * u;
        else sp = (70 + Math.sqrt(rnd()) * 165) * u;
        const col = kind === "willow" ? palette[0] : cols[i % cols.length];
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp * (kind === "ring" ? 0.62 : 1),
          life: 0,
          max: kind === "willow" ? 2.6 + rnd() * 0.8 : 1.3 + rnd() * 0.7,
          c: col,
          w: kind === "willow" ? 1.2 : 1.7,
          drag: kind === "willow" ? 1.9 : 1.35,
          g: (kind === "willow" ? 60 : 42) * u,
          flicker: kind === "crackle",
        });
      }
    };

    // choreography for the opening; afterwards a gentle random show
    const script: [number, number, number, Kind, number][] =
      slot === "opening"
        ? [
            [0.3, 0.5, 0.3, "peony", 1],
            [1.0, 0.25, 0.22, "ring", 0.8],
            [1.5, 0.75, 0.26, "ring", 0.8],
            [2.2, 0.4, 0.18, "willow", 1],
            [2.7, 0.66, 0.34, "crackle", 0.8],
            [3.3, 0.18, 0.36, "peony", 0.7],
            [3.6, 0.84, 0.32, "peony", 0.7],
            [4.4, 0.5, 0.2, "peony", 1.25],
            [5.2, 0.3, 0.27, "ring", 1],
            [5.2, 0.7, 0.27, "ring", 1],
            [5.5, 0.5, 0.16, "willow", 1.3],
          ]
        : [];
    let scriptIdx = 0;
    let nextRandom = slot === "opening" ? 7.2 : slot === "hero" ? 0.6 : 0.4;

    const randomShow = () => {
      if (slot === "hero") {
        const left = rnd() < 0.5;
        launch(left ? 0.1 + rnd() * 0.2 : 0.7 + rnd() * 0.2, 0.08 + rnd() * 0.14, rnd() < 0.5 ? "peony" : "ring", 0.7);
        nextRandom += 2 + rnd() * 1.6;
      } else {
        const kinds: Kind[] = ["peony", "ring", "willow", "crackle"];
        launch(0.15 + rnd() * 0.7, 0.14 + rnd() * 0.24, kinds[Math.floor(rnd() * 4)], 0.8 + rnd() * 0.4);
        nextRandom += (slot === "event" ? 0.9 : 1.1) + rnd() * 1;
      }
    };

    let t = 0;
    let raf = 0;
    let last = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (const f of flashes) {
        const k = 1 - f.life / 0.35;
        if (k <= 0) continue;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(${f.c[0]},${f.c[1]},${f.c[2]},${0.28 * k * alphaK})`);
        g.addColorStop(1, `rgba(${f.c[0]},${f.c[1]},${f.c[2]},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }
      ctx.lineCap = "round";
      for (const r of rockets) {
        ctx.strokeStyle = `rgba(255,236,200,${0.85 * alphaK})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x, r.y + 14);
        ctx.stroke();
      }
      for (const p of particles) {
        const k = 1 - p.life / p.max;
        let a = Math.min(1, k * 1.6) * alphaK;
        if (p.flicker && k < 0.6) a *= rnd() < 0.5 ? 0.15 : 1;
        // neon: a soft wide halo, then a hot core
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${(a * 0.22).toFixed(3)})`;
        ctx.lineWidth = p.w * 3;
        ctx.stroke();
        ctx.strokeStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a.toFixed(3)})`;
        ctx.lineWidth = p.w * (0.6 + k * 0.7);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const step = (dt: number) => {
      t += dt;
      while (scriptIdx < script.length && script[scriptIdx][0] <= t) {
        const [, fx, fy, kind, s] = script[scriptIdx++];
        launch(fx, fy, kind, s, kind === "willow" ? [palette[0]] : undefined);
      }
      if (t >= nextRandom) randomShow();

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        r.vy *= 1 - 0.9 * dt;
        if (particles.length < cap && rnd() < 0.6) {
          particles.push({ x: r.x, y: r.y + 6, px: r.x, py: r.y + 4, vx: (rnd() - 0.5) * 14, vy: 20, life: 0, max: 0.35, c: palette[2], w: 1, drag: 2, g: 30, flicker: false });
        }
        if (r.y <= r.ty || r.vy > -60) {
          burst(r.x, r.y, r.kind, r.c, r.scale);
          rockets.splice(i, 1);
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.max) {
          particles.splice(i, 1);
          continue;
        }
        // trail start lags behind: a short streak along the velocity
        p.px = p.x - p.vx * 0.085;
        p.py = p.y - p.vy * 0.085;
        const drag = Math.exp(-p.drag * dt);
        p.vx *= drag;
        p.vy = p.vy * drag + p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        flashes[i].life += dt;
        if (flashes[i].life > 0.35) flashes.splice(i, 1);
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (!playingRef.current || document.hidden) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reducedMotion || raf || !playingRef.current || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    startRef.current = start;

    /** Finished still: frozen chrysanthemums drawn as radial streaks. */
    function drawStill() {
      ctx!.clearRect(0, 0, W, H);
      ctx!.globalCompositeOperation = "lighter";
      ctx!.lineCap = "round";
      const shells =
        slot === "hero"
          ? [
              [0.16, 0.12, 0.7, 0],
              [0.84, 0.18, 0.6, 1],
            ]
          : slot === "event"
            ? [
                [0.3, 0.32, 0.8, 0],
                [0.7, 0.26, 0.9, 1],
                [0.52, 0.18, 0.5, 2],
              ]
            : [
                [0.5, 0.2, 1.25, 0],
                [0.24, 0.3, 0.8, 1],
                [0.78, 0.28, 0.85, 3],
                [0.36, 0.12, 0.5, 2],
              ];
      for (const [fx, fy, s, ci] of shells) {
        const x = fx * W;
        const y = fy * H;
        const R = 130 * unit() * s * (small ? 0.75 : 1);
        const col = palette[ci];
        const g = ctx!.createRadialGradient(x, y, 0, x, y, R * 0.7);
        g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${0.18 * alphaK})`);
        g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
        ctx!.fillStyle = g;
        ctx!.fillRect(x - R, y - R, R * 2, R * 2);
        const n = 48;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const r0 = R * 0.45;
          const r1 = R * (0.92 + ((i * 37) % 10) / 100);
          const droop = R * 0.12;
          const c2 = i % 3 === 0 ? palette[(ci + 1) % palette.length] : col;
          const grad = ctx!.createLinearGradient(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1 + droop);
          grad.addColorStop(0, `rgba(${c2[0]},${c2[1]},${c2[2]},0)`);
          grad.addColorStop(1, `rgba(${c2[0]},${c2[1]},${c2[2]},${0.95 * alphaK})`);
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 1.4;
          ctx!.beginPath();
          ctx!.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
          ctx!.quadraticCurveTo(x + Math.cos(a) * (r0 + r1) * 0.5, y + Math.sin(a) * (r0 + r1) * 0.5, x + Math.cos(a) * r1, y + Math.sin(a) * r1 + droop);
          ctx!.stroke();
        }
      }
      ctx!.globalCompositeOperation = "source-over";
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const onVis = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVis);
    start();
    return () => {
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      if (raf) cancelAnimationFrame(raf);
      startRef.current = () => {};
    };
  }, [palette, slot, eventIndex, reducedMotion]);

  const bg = `linear-gradient(180deg, ${c.pageDeep} 0%, ${c.page} 55%, ${mix(c.page, c.blush, 0.2)} 88%, ${mix(c.page, c.gold, 0.12)} 100%)`;

  return (
    <SceneRoot kind="fw" slot={slot} playing={playing} reducedMotion={reducedMotion} background={bg}>
      <canvas ref={canvasRef} />
      <div className="scn-layer" style={{ opacity: slot === "hero" ? 0.85 : 1 }}>
        <Skyline
          w={w}
          h={h}
          seed={3 + eventIndex}
          k={slot === "event" ? 0.6 : 1}
          near={mix(c.pageDeep, "#000000", 0.25)}
          far={mix(c.page, c.blushDeep, 0.22)}
          lit={c.gold}
        />
      </div>
    </SceneRoot>
  );
}

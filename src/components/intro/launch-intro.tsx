"use client";

import { useEffect, useRef, useState } from "react";
import { INTRO_KEY, updateBoot } from "@/lib/boot-script";
import { beginEntrance, sceneEvents, sceneState } from "@/lib/scene-state";

/**
 * The launch film, in three acts that hand off to the live page:
 *
 *  1. Ignition  — a gold horizon draws itself and a single spark (the
 *                 invitation) lifts off like a rocket, leaving a comet trail.
 *  2. Flight    — the spark punches into the galaxy footage; three lines ride
 *                 the film, timed to the footage, about where the invite goes.
 *  3. Arrival   — the galaxy core blooms, the film dissolves into the live
 *                 WebGL galaxy (held on the film's last framing), the camera
 *                 glides to the hero view and the headline rises in.
 *
 * Plays once per visitor; Skip, Esc, scroll or a tap on Skip jump straight to
 * the page. Silent: the footage has no audio track.
 */

type Phase = "ignite" | "flight" | "arrive";

const IGNITE_MS = 2300;
const LIFTOFF_AT = 900;
const HOLD_MAX_MS = 3500;
const ARRIVE_LEAD = 0.9; // seconds before the film ends when the bloom starts
const DISSOLVE_MS = 1100;
const SKIP_FADE_MS = 380;
const REVEAL_MS = 2600;

/** Core of the galaxy in the film's final frame, as fractions of the frame. */
const CORE = { x: 0.524, y: 0.558 };

const LINES: { at: number; text: string }[] = [
  { at: 0.15, text: "Past the forwards and the noise," },
  { at: 2.3, text: "past the glance and the scroll," },
  { at: 4.35, text: "to the people who matter most." },
];
const IGNITE_LINE = "Every celebration begins with one invitation.";

function filmSource() {
  return window.innerWidth >= 900 && window.devicePixelRatio * window.innerHeight > 1100
    ? "/intro/flight-1080.mp4"
    : "/intro/flight-720.mp4";
}

export function LaunchIntro() {
  const layerRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);
  const bleedRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<() => void>(() => {});
  const [run, setRun] = useState(0);
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<Phase>("ignite");
  const [line, setLine] = useState<string>("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const onReplay = () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      sceneState.entrance = null;
      updateBoot({ intro: "play" });
      setRun((r) => r + 1);
    };
    document.addEventListener(sceneEvents.introReplay, onReplay);
    return () => document.removeEventListener(sceneEvents.introReplay, onReplay);
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    const sky = skyRef.current;
    const film = filmRef.current;
    const bleed = bleedRef.current;
    const frame = frameRef.current;
    if (!layer || !sky || !film || !bleed || !frame) return;
    if (window.__intellateBoot?.intro !== "play") return;

    let stopped = false;
    let raf = 0;
    let filmReady = false;
    let arriving = false;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    /* eslint-disable react-hooks/set-state-in-effect -- the effect drives a timed sequence */
    setActive(true);
    setPhase("ignite");
    setLine(IGNITE_LINE);
    setStatus("");
    /* eslint-enable react-hooks/set-state-in-effect */
    layer.style.opacity = "";
    layer.style.transition = "";

    // ---------- Film: load during ignition so flight starts without a wait.
    const src = filmSource();
    for (const v of [film, bleed]) {
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = src;
      v.currentTime = 0;
    }
    const onReady = () => (filmReady = true);
    film.addEventListener("canplaythrough", onReady);
    film.addEventListener("loadeddata", onReady);

    const cleanupFilm = () => {
      for (const v of [film, bleed]) {
        v.pause();
        v.removeAttribute("src");
        v.load();
      }
    };

    const finish = (how: "settle" | "arrival", reason: string) => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      try {
        localStorage.setItem(INTRO_KEY, "1");
      } catch {}
      beginEntrance(how);
      updateBoot({ intro: "reveal" });
      document.dispatchEvent(new CustomEvent(sceneEvents.introEnd, { detail: reason }));
      const fade = how === "settle" ? DISSOLVE_MS : SKIP_FADE_MS;
      layer.style.transition = `opacity ${fade}ms cubic-bezier(.4,0,.2,1)`;
      layer.style.opacity = "0";
      setStatus(reason === "ended" ? "Intro finished." : "Intro skipped.");
      window.setTimeout(() => {
        setActive(false);
        setLine("");
        cleanupFilm();
      }, fade);
      window.setTimeout(() => {
        if (window.__intellateBoot?.intro === "reveal") updateBoot({ intro: "done" });
      }, fade + REVEAL_MS);
    };
    skipRef.current = () => finish("arrival", "user");

    // ---------- Act 3: bloom at the core, then dissolve into the live galaxy.
    const placeCore = () => {
      const r = frame.getBoundingClientRect();
      layer.style.setProperty("--core-x", `${r.left + r.width * CORE.x}px`);
      layer.style.setProperty("--core-y", `${r.top + r.height * CORE.y}px`);
    };
    const arrive = () => {
      if (arriving || stopped) return;
      arriving = true;
      placeCore();
      setPhase("arrive");
      setLine("");
      later(() => finish("settle", "ended"), ARRIVE_LEAD * 1000);
    };

    // ---------- Act 2: flight. Lines follow the footage's own clock.
    const startFlight = () => {
      if (stopped) return;
      setPhase("flight");
      setLine("");
      bleed.play().catch(() => {});
      film.play().catch((err: unknown) => {
        if (!(err instanceof DOMException && err.name === "AbortError")) finish("arrival", "autoplay-blocked");
      });
    };
    const onTime = () => {
      const d = film.duration || 6.8;
      const t = film.currentTime;
      if (Math.abs(bleed.currentTime - t) > 0.1) bleed.currentTime = t;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${(IGNITE_MS / 1000 + t) / (IGNITE_MS / 1000 + d)})`;
      if (!arriving) {
        let current = "";
        for (const l of LINES) if (t >= l.at) current = l.text;
        setLine(current);
      }
      if (t >= d - ARRIVE_LEAD) arrive();
    };
    const onEnded = () => arrive();
    const onError = () => finish("arrival", "missing");
    film.addEventListener("timeupdate", onTime);
    film.addEventListener("ended", onEnded);
    film.addEventListener("error", onError);

    // ---------- Act 1: ignition, drawn on canvas.
    const ctx = sky.getContext("2d");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      sky.width = Math.round(innerWidth * dpr);
      sky.height = Math.round(innerHeight * dpr);
    };
    size();
    window.addEventListener("resize", size);

    type Star = { x: number; y: number; z: number };
    type Ember = { x: number; y: number; vx: number; vy: number; life: number };
    const stars: Star[] = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() }));
    const embers: Ember[] = [];
    const trail: { x: number; y: number }[] = [];
    let clock = 0;
    let held = 0;
    let last = performance.now();
    const easeInCubic = (k: number) => k * k * k;

    const draw = (now: number) => {
      if (stopped) return;
      const dt = Math.min(50, now - last);
      last = now;
      // Hold on the launch pad (spark breathing) until the film can play.
      if (clock >= LIFTOFF_AT - 50 && !filmReady && held < HOLD_MAX_MS) held += dt;
      else clock += dt;
      if (held >= HOLD_MAX_MS && !filmReady) {
        finish("arrival", "slow");
        return;
      }

      const W = sky.width;
      const H = sky.height;
      const k = Math.min(1, clock / IGNITE_MS);
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${(k * IGNITE_MS) / (IGNITE_MS + 6800)})`;
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const horizonY = H * 0.74;
      const lift = Math.max(0, (clock - LIFTOFF_AT) / (IGNITE_MS - LIFTOFF_AT));
      const rise = easeInCubic(lift);
      const speed = lift * lift * 3;

      // Starfield: streaks lengthen as the spark accelerates.
      for (const s of stars) {
        s.y += (0.00004 + speed * 0.0016) * (0.4 + s.z) * dt;
        if (s.y > 1) {
          s.y -= 1;
          s.x = Math.random();
        }
        const x = s.x * W;
        const y = s.y * H;
        const len = (1 + speed * 26 * s.z) * dpr;
        ctx.strokeStyle = `rgba(242,233,216,${0.15 + 0.45 * s.z})`;
        ctx.lineWidth = (0.6 + s.z) * dpr;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - len);
        ctx.stroke();
      }

      // Horizon draws outward from the centre, then falls away on lift-off.
      const draw01 = Math.min(1, clock / 700);
      const half = (W * 0.36) * (1 - Math.pow(1 - draw01, 3));
      const hy = horizonY + rise * H * 0.35;
      const grad = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
      grad.addColorStop(0, "rgba(216,181,106,0)");
      grad.addColorStop(0.5, `rgba(216,181,106,${0.85 * (1 - lift)})`);
      grad.addColorStop(1, "rgba(216,181,106,0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx - half, hy);
      ctx.lineTo(cx + half, hy);
      ctx.stroke();

      // The spark: breathes on the pad, then rockets up and out of frame.
      const breathe = 1 + 0.18 * Math.sin(now / 160);
      const sy = horizonY - rise * (horizonY + H * 0.25);
      const sx = cx + Math.sin(lift * 5) * 4 * dpr * lift;
      if (lift > 0) trail.push({ x: sx, y: sy });
      if (trail.length > 28) trail.shift();
      if (trail.length > 1) {
        const tail = trail[0];
        const tg = ctx.createLinearGradient(sx, sy, tail.x, tail.y + 90 * dpr);
        tg.addColorStop(0, "rgba(255,240,205,0.95)");
        tg.addColorStop(0.35, "rgba(216,181,106,0.55)");
        tg.addColorStop(1, "rgba(216,181,106,0)");
        ctx.strokeStyle = tg;
        ctx.lineCap = "round";
        ctx.lineWidth = (2.5 + speed * 2.2) * dpr;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tail.x, tail.y + 90 * dpr);
        ctx.stroke();
      }
      if (lift > 0 && lift < 0.95) {
        for (let i = 0; i < 3; i++) {
          embers.push({
            x: sx + (Math.random() - 0.5) * 6 * dpr,
            y: sy + 6 * dpr,
            vx: (Math.random() - 0.5) * 0.12 * dpr,
            vy: (0.05 + Math.random() * 0.12) * dpr,
            life: 1,
          });
        }
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += 0.0004 * dt * dpr;
        e.life -= dt / 700;
        if (e.life <= 0) {
          embers.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(232,196,120,${e.life * 0.8})`;
        ctx.fillRect(e.x, e.y, 1.6 * dpr, 1.6 * dpr);
      }
      const r = (lift > 0 ? 5 + speed * 2 : 4 * breathe) * dpr;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 7);
      glow.addColorStop(0, "rgba(255,248,230,1)");
      glow.addColorStop(0.18, "rgba(255,226,160,0.85)");
      glow.addColorStop(1, "rgba(216,181,106,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 7, 0, Math.PI * 2);
      ctx.fill();

      // Breaking through: a light wash as the spark leaves the frame.
      if (k > 0.86) {
        const w = (k - 0.86) / 0.14;
        ctx.fillStyle = `rgba(255,244,220,${Math.sin(w * Math.PI) * 0.9})`;
        ctx.fillRect(0, 0, W, H);
      }

      if (clock >= IGNITE_MS - 120 && phaseRef.current === "ignite") {
        phaseRef.current = "flight";
        startFlight();
      }
      if (clock < IGNITE_MS + 400) raf = requestAnimationFrame(draw);
    };
    const phaseRef = { current: "ignite" as Phase };
    raf = requestAnimationFrame(draw);

    // ---------- Ways out.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish("arrival", "user");
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 30) finish("arrival", "user");
    };
    const onVisibility = () => {
      if (document.hidden) {
        film.pause();
        bleed.pause();
      } else if (phaseRef.current === "flight" && !stopped) {
        film.play().catch(() => {});
        bleed.play().catch(() => {});
      }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      film.removeEventListener("canplaythrough", onReady);
      film.removeEventListener("loadeddata", onReady);
      film.removeEventListener("timeupdate", onTime);
      film.removeEventListener("ended", onEnded);
      film.removeEventListener("error", onError);
      window.removeEventListener("resize", size);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", onVisibility);
      cleanupFilm();
    };
  }, [run]);

  return (
    <>
      <div ref={layerRef} className="launch" data-phase={phase} data-active={active ? "" : undefined}>
        <canvas ref={skyRef} className="launch-sky" aria-hidden="true" />
        <div className="launch-film" aria-hidden="true">
          <video ref={bleedRef} className="launch-bleed" muted playsInline preload="none" tabIndex={-1} />
          <div ref={frameRef} className="launch-frame">
            <video ref={filmRef} className="launch-video" muted playsInline preload="none" tabIndex={-1} />
          </div>
        </div>
        <div className="launch-bloom" aria-hidden="true" />
        <p className="launch-line" aria-hidden="true" key={line}>
          {line}
        </p>
        <div className="launch-progress" aria-hidden="true">
          <span ref={progressRef} />
        </div>
        <button type="button" className="launch-skip" onClick={() => skipRef.current()}>
          Skip intro
        </button>
      </div>
      <p className="sr-only" role="status">
        {status}
      </p>
    </>
  );
}

export function ReplayIntroButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => document.dispatchEvent(new CustomEvent(sceneEvents.introReplay))}
    >
      Replay intro
    </button>
  );
}

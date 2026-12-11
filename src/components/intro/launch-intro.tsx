"use client";

import { useEffect, useRef, useState } from "react";
import { INTRO_KEY, updateBoot } from "@/lib/boot-script";
import { beginEntrance, sceneEvents, sceneState } from "@/lib/scene-state";

/**
 * The launch film, in three acts that hand off to the live page:
 *
 *  1. The box    — a hairline gold square draws itself in the dark:
 *                  "Most ideas stay inside the box."
 *  2. Outside it — light breaks through, the four sides fly apart and the
 *                  galaxy footage opens out to fill the screen:
 *                  "We think outside it." Lines then ride the footage's clock.
 *  3. Arrival    — the core flares and the film dissolves into the live
 *                  WebGL galaxy, framed exactly as the last frame was, which
 *                  then glides to the hero view as the headline rises in.
 *
 * Full screen at any aspect: landscape screens get a 16:9 cut, portrait
 * screens a 9:13 cut, both object-fit: cover. Plays once per visitor; Skip,
 * Esc, scroll or swipe jump straight to the page. Silent.
 */

type Phase = "box" | "open" | "arrive";

const BOX_MS = 3000; // act 1 length
const HOLD_MAX_MS = 4000; // extra wait on the box for a slow connection
const ARRIVE_LEAD = 0.85; // seconds before the film ends when arrival starts
const DISSOLVE_MS = 1200;
const SKIP_FADE_MS = 380;
const REVEAL_MS = 2600;
const FILM_SECONDS = 6.8;

type Cut = { src: string; w: number; h: number; core: { x: number; y: number }; srcScale: number };

/**
 * Two cuts of the same 1080×1560 source. `core` is the galaxy core in the
 * last frame (fractions of the cut); `srcScale` converts cut pixels to
 * source pixels so the live galaxy can be matched to the film's scale.
 */
const CUTS: Record<"wide" | "tall", Cut> = {
  wide: { src: "/intro/flight-wide.mp4", w: 1600, h: 900, core: { x: 0.524, y: 0.52 }, srcScale: 1080 / 1600 },
  tall: { src: "/intro/flight-tall.mp4", w: 720, h: 1040, core: { x: 0.524, y: 0.558 }, srcScale: 1080 / 720 },
};

/** `match` pose was calibrated with the whole source height-fit on screen. */
const MATCH = { distance: 0.85, sourceH: 1560 };

const OPEN_LINE = "We think outside it.";
const FILM_LINES: { at: number; text: string; kind: "statement" | "whisper" }[] = [
  { at: 0, text: OPEN_LINE, kind: "statement" },
  { at: 2.4, text: "Beyond templates. Beyond the ordinary.", kind: "whisper" },
  { at: 4.05, text: "You’re in the right place.", kind: "statement" },
];

function pickCut(): Cut {
  return window.innerWidth >= window.innerHeight ? CUTS.wide : CUTS.tall;
}

/** Where object-fit: cover puts the core, and how big the film's galaxy is. */
function measure(cut: Cut) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const s = Math.max(W / cut.w, H / cut.h);
  const coreX = (W - cut.w * s) / 2 + cut.core.x * cut.w * s;
  const coreY = (H - cut.h * s) / 2 + cut.core.y * cut.h * s;
  const filmScale = s / cut.srcScale; // screen px per source px
  const calibrated = H / MATCH.sourceH;
  return {
    coreX,
    coreY,
    match: { distance: MATCH.distance * (calibrated / filmScale), screenX: coreX / W, screenY: coreY / H },
  };
}

export function LaunchIntro() {
  const layerRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<() => void>(() => {});
  const [run, setRun] = useState(0);
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<Phase>("box");
  const [line, setLine] = useState<(typeof FILM_LINES)[number] | null>(null);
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
    const film = filmRef.current;
    if (!layer || !film) return;
    if (window.__intellateBoot?.intro !== "play") return;

    let stopped = false;
    let opened = false;
    let arriving = false;
    let filmReady = false;
    let raf = 0;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const started = performance.now();

    /* eslint-disable react-hooks/set-state-in-effect -- the effect drives a timed sequence */
    setActive(true);
    setPhase("box");
    setLine(null);
    setStatus("");
    /* eslint-enable react-hooks/set-state-in-effect */
    layer.style.opacity = "";
    layer.style.transition = "";

    const cut = pickCut();
    const place = () => {
      const m = measure(cut);
      layer.style.setProperty("--core-x", `${m.coreX}px`);
      layer.style.setProperty("--core-y", `${m.coreY}px`);
      sceneState.match = m.match;
    };
    place();
    window.addEventListener("resize", place);

    film.muted = true;
    film.playsInline = true;
    film.preload = "auto";
    film.src = cut.src;
    film.currentTime = 0;
    const onReady = () => (filmReady = true);
    film.addEventListener("canplaythrough", onReady);
    film.addEventListener("loadeddata", onReady);

    const total = BOX_MS / 1000 + FILM_SECONDS;
    const tick = () => {
      if (stopped) return;
      const elapsed = opened ? BOX_MS / 1000 + film.currentTime : Math.min(BOX_MS, performance.now() - started) / 1000;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, elapsed / total)})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const cleanupFilm = () => {
      film.pause();
      film.removeAttribute("src");
      film.load();
    };

    const finish = (how: "settle" | "arrival", reason: string) => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      try {
        localStorage.setItem(INTRO_KEY, "1");
      } catch {}
      if (how === "arrival") sceneState.match = null;
      beginEntrance(how);
      updateBoot({ intro: "reveal" });
      document.dispatchEvent(new CustomEvent(sceneEvents.introEnd, { detail: reason }));
      const fade = how === "settle" ? DISSOLVE_MS : SKIP_FADE_MS;
      layer.style.transition = `opacity ${fade}ms cubic-bezier(.4,0,.2,1)`;
      layer.style.opacity = "0";
      setStatus(reason === "ended" ? "Intro finished." : "Intro skipped.");
      window.setTimeout(() => {
        setActive(false);
        setLine(null);
        cleanupFilm();
      }, fade);
      window.setTimeout(() => {
        if (window.__intellateBoot?.intro === "reveal") updateBoot({ intro: "done" });
      }, fade + REVEAL_MS);
    };
    skipRef.current = () => finish("arrival", "user");

    // ---------- Act 1 → 2: the box opens once its moment is over and the film can play.
    const open = () => {
      if (opened || stopped) return;
      opened = true;
      setPhase("open");
      setLine(FILM_LINES[0]);
      film.play().catch((err: unknown) => {
        if (!(err instanceof DOMException && err.name === "AbortError")) finish("arrival", "autoplay-blocked");
      });
    };
    const tryOpen = (waited: number) => {
      if (stopped) return;
      if (filmReady) open();
      else if (waited >= HOLD_MAX_MS) finish("arrival", "slow");
      else later(() => tryOpen(waited + 150), 150);
    };
    later(() => tryOpen(0), BOX_MS);

    // ---------- Act 3: arrival.
    const arrive = () => {
      if (arriving || stopped) return;
      arriving = true;
      place();
      setPhase("arrive"); // the last line keeps playing through the dissolve
      later(() => finish("settle", "ended"), ARRIVE_LEAD * 1000);
    };

    const onTime = () => {
      const d = film.duration || FILM_SECONDS;
      const t = film.currentTime;
      if (!arriving) {
        let current = FILM_LINES[0];
        for (const l of FILM_LINES) if (t >= l.at) current = l;
        setLine(current);
      }
      if (t >= d - ARRIVE_LEAD) arrive();
    };
    const onEnded = () => arrive();
    const onError = () => finish("arrival", "missing");
    film.addEventListener("timeupdate", onTime);
    film.addEventListener("ended", onEnded);
    film.addEventListener("error", onError);

    // ---------- Ways out.
    let touchY = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish("arrival", "user");
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 30) finish("arrival", "user");
    };
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0);
    const onTouchMove = (e: TouchEvent) => {
      if (Math.abs((e.touches[0]?.clientY ?? 0) - touchY) > 60) finish("arrival", "user");
    };
    const onVisibility = () => {
      if (document.hidden) film.pause();
      else if (opened && !stopped) film.play().catch(() => {});
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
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
      window.removeEventListener("resize", place);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("visibilitychange", onVisibility);
      cleanupFilm();
    };
  }, [run]);

  return (
    <>
      <div ref={layerRef} className="launch" data-phase={phase} data-active={active ? "" : undefined}>
        <div className="launch-film" aria-hidden="true">
          <video ref={filmRef} className="launch-video" muted playsInline preload="none" tabIndex={-1} />
        </div>
        <div className="launch-grain" aria-hidden="true" />
        <div className="launch-box" aria-hidden="true">
          <i className="launch-edge launch-edge-t" />
          <i className="launch-edge launch-edge-r" />
          <i className="launch-edge launch-edge-b" />
          <i className="launch-edge launch-edge-l" />
          <p className="launch-inside">
            Most ideas stay
            <br />
            inside the box.
          </p>
        </div>
        <div className="launch-flare" aria-hidden="true" />
        <div className="launch-bloom" aria-hidden="true" />
        {line && (
          <p className="launch-line" data-kind={line.kind} aria-hidden="true" key={line.text}>
            {line.text}
          </p>
        )}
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

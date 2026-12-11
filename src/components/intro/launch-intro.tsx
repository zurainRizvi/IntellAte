"use client";

import { useEffect, useRef, useState } from "react";
import { INTRO_KEY, updateBoot } from "@/lib/boot-script";
import { beginEntrance, sceneEvents, sceneState } from "@/lib/scene-state";

/**
 * The launch film: motion graphics made in code (film/, Remotion), rendered
 * natively for landscape (1920×1080) and portrait (1080×1920) screens so it is
 * sharp and full screen everywhere.
 *
 *   Most ideas stay inside the box → We think outside it → a galaxy forms with
 *   the invitation in orbit (date, venue, music, card, RSVP) → You're in the
 *   right place → it gathers to one point of light.
 *
 * As that light fades the film dissolves and the live WebGL galaxy flies in
 * from it, then the headline rises. Plays once per visitor; Skip (or Esc,
 * scroll, swipe) goes straight to the page. Silent.
 */

const DISSOLVE_MS = 900;
const SKIP_FADE_MS = 380;
const REVEAL_MS = 2600;
const START_TIMEOUT_MS = 4500;
/** Seconds before the end when the hand-off starts: the light is fading. */
const HANDOFF_LEAD = 0.45;

function filmSource() {
  return window.innerWidth >= window.innerHeight ? "/intro/launch-wide.mp4" : "/intro/launch-tall.mp4";
}

export function LaunchIntro() {
  const layerRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<() => void>(() => {});
  const [run, setRun] = useState(0);
  const [active, setActive] = useState(false);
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
    let raf = 0;

    /* eslint-disable react-hooks/set-state-in-effect -- the effect drives a timed sequence */
    setActive(true);
    setStatus("");
    /* eslint-enable react-hooks/set-state-in-effect */
    layer.style.opacity = "";
    layer.style.transition = "";

    const cleanupFilm = () => {
      film.pause();
      film.removeAttribute("src");
      film.load();
    };

    const finish = (reason: string) => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      clearTimeout(startTimer);
      try {
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {}
      beginEntrance("arrival");
      updateBoot({ intro: "reveal" });
      document.dispatchEvent(new CustomEvent(sceneEvents.introEnd, { detail: reason }));
      const fade = reason === "ended" ? DISSOLVE_MS : SKIP_FADE_MS;
      layer.style.transition = `opacity ${fade}ms cubic-bezier(.4,0,.2,1)`;
      layer.style.opacity = "0";
      // While it dissolves, the overlay is decoration only: clicks and hit-testing
      // (screen readers, audits) go straight to the page underneath.
      layer.style.pointerEvents = "none";
      layer.setAttribute("aria-hidden", "true");
      setStatus(reason === "ended" ? "Intro finished." : "Intro skipped.");
      window.setTimeout(() => {
        setActive(false);
        cleanupFilm();
      }, fade);
      window.setTimeout(() => {
        if (window.__intellateBoot?.intro === "reveal") updateBoot({ intro: "done" });
      }, fade + REVEAL_MS);
    };
    skipRef.current = () => finish("user");

    const tick = () => {
      if (stopped) return;
      const d = film.duration || 10;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, film.currentTime / d)})`;
      if (film.currentTime >= d - HANDOFF_LEAD) finish("ended");
      else raf = requestAnimationFrame(tick);
    };

    const startTimer = window.setTimeout(() => finish("slow"), START_TIMEOUT_MS);
    const onPlaying = () => clearTimeout(startTimer);
    const onEnded = () => finish("ended");
    const onError = () => finish("missing");
    film.addEventListener("playing", onPlaying);
    film.addEventListener("ended", onEnded);
    film.addEventListener("error", onError);

    film.muted = true;
    film.playsInline = true;
    film.preload = "auto";
    film.src = filmSource();
    film.currentTime = 0;
    film.play().catch((err: unknown) => {
      if (!(err instanceof DOMException && err.name === "AbortError")) finish("autoplay-blocked");
    });
    raf = requestAnimationFrame(tick);

    // ---------- Ways out.
    let touchY = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish("user");
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 30) finish("user");
    };
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0);
    const onTouchMove = (e: TouchEvent) => {
      if (Math.abs((e.touches[0]?.clientY ?? 0) - touchY) > 60) finish("user");
    };
    const onVisibility = () => {
      if (document.hidden) film.pause();
      else if (!stopped) film.play().catch(() => {});
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      clearTimeout(startTimer);
      film.removeEventListener("playing", onPlaying);
      film.removeEventListener("ended", onEnded);
      film.removeEventListener("error", onError);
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
      <div ref={layerRef} className="launch" data-active={active ? "" : undefined}>
        <video ref={filmRef} className="launch-video" muted playsInline preload="none" tabIndex={-1} aria-hidden="true" />
        <div className="launch-progress" aria-hidden="true">
          <span ref={progressRef} />
        </div>
        <button type="button" className="launch-skip" onClick={() => skipRef.current()} aria-keyshortcuts="Escape">
          Skip intro
          <kbd className="launch-kbd" aria-hidden="true">
            Esc
          </kbd>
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

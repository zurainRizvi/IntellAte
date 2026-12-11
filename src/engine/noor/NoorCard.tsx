"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { Music2, VolumeX } from "lucide-react";
import { defaultLayoutOrder, type CardConfig, type LayoutBlock } from "@/engine/schema";
import { CardProvider, useCard } from "./context";
import { fontStack, fontVariableClasses, italicFaces, scriptFaces, singleWeightFaces } from "./fonts";
import { mediaUrl } from "./format";
import OpeningStage from "./components/OpeningStage";
import Blessing from "./components/Blessing";
import ScratchReveal from "./components/ScratchReveal";
import Countdown from "./components/Countdown";
import EventCard from "./components/EventCard";
import EventSchedule from "./components/EventSchedule";
import FarewellCard from "./components/FarewellCard";
import ClosingStage from "./components/ClosingStage";
import { LazySnap } from "./components/shared";
import "./noor.css";

export type NoorCardProps = {
  config: CardConfig;
  /** Rendered inside a phone-frame iframe: no site chrome, no page scrollbars. */
  embed?: boolean;
};

/** CSS custom properties for the card root, all derived from config.look. */
function rootVars(config: CardConfig): React.CSSProperties {
  const c = config.look.colors;
  const f = config.look.fonts;
  return {
    "--nc-page": c.page,
    "--nc-page-deep": c.pageDeep,
    "--nc-card": c.card,
    "--nc-card-solid": c.cardSolid,
    "--nc-sand": c.sand,
    "--nc-ink": c.ink,
    "--nc-ink-soft": c.inkSoft,
    "--nc-muted": c.muted,
    "--nc-gold": c.gold,
    "--nc-gold-soft": c.goldSoft,
    "--nc-gold-line": c.goldLine,
    "--nc-blush": c.blush,
    "--nc-blush-soft": c.blushSoft,
    "--nc-blush-deep": c.blushDeep,
    "--nc-blush-line": c.blushLine,
    "--nc-cream-glass": c.creamGlass,
    "--nc-white": c.white,
    "--nc-radius": config.look.radius,
    "--nc-shadow": config.look.shadow,
    "--nc-display": fontStack(f.display, "display"),
    "--nc-body": fontStack(f.body, "body"),
    "--nc-rtl": fontStack(f.rtl, "rtl"),
    // Single-weight faces must not be synthesised bold; faces without italics stay upright.
    "--nc-display-weight": singleWeightFaces.has(f.display.trim().toLowerCase()) ? 400 : 500,
    "--nc-em-style": italicFaces.has(f.display.trim().toLowerCase()) ? "italic" : "normal",
    // Script display faces are unreadable at lede sizes: ledes fall back to the body face.
    "--nc-lede-font": scriptFaces.has(f.display.trim().toLowerCase()) ? "var(--nc-body)" : "var(--nc-display)",
    // Nastaliq needs far more leading than Naskh.
    "--nc-rtl-lh": /nastaliq/i.test(f.rtl) ? 2.1 : 1.75,
  } as React.CSSProperties;
}

/** The whole invitation, rendered from one CardConfig. */
export function NoorCard({ config, embed = false }: NoorCardProps) {
  const scrollerRef = useRef<HTMLElement | null>(null);
  return (
    <CardProvider config={config} embed={embed} scrollerRef={scrollerRef}>
      <NoorFlow />
    </CardProvider>
  );
}

function NoorFlow() {
  const { config, locale, setLocale, embed, scrollerRef, t } = useCard();
  const reducedMotion = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const wantMusic = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [storyReady, setStoryReady] = useState(false);
  const { sections } = config;
  const music = config.media.music;
  const version = config.media.version;

  // First paint: the opening poster is the only thing worth fetching early.
  const poster = mediaUrl(config.media.opening?.poster, version);
  if (poster) preload(poster, { as: "image", fetchPriority: "high" });

  const setScroller = useCallback(
    (node: HTMLElement | null) => {
      scrollerRef.current = node;
    },
    [scrollerRef],
  );

  /* --app-h: a stable viewport height on the card root (never on <html>). */
  useEffect(() => {
    const root = rootRef.current;
    const main = scrollerRef.current;
    if (!root || !main) return;
    let typing = false;
    let lastWidth = window.innerWidth;
    const apply = () => {
      if (typing) return;
      const next = root.clientHeight || window.innerHeight;
      const width = window.innerWidth;
      const prev = Number.parseFloat(root.style.getPropertyValue("--app-h")) || 0;
      const widthChanged = Math.abs(width - lastWidth) > 30;
      lastWidth = width;
      // Toolbar and keyboard shrink innerHeight; shrinking --app-h collapses the RSVP page.
      if (!widthChanged && prev && next < prev - 1) return;
      root.style.setProperty("--app-h", `${next}px`);
    };
    apply();

    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) typing = true;
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        const active = document.activeElement;
        if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return;
        typing = false;
        apply();
      }, 450);
    };

    /* Pinch / double-tap zoom off inside the card (iOS often ignores user-scalable). */
    const blockZoom = (e: Event) => e.preventDefault();
    let lastTouchEnd = 0;
    const blockDoubleTapZoom = (e: TouchEvent) => {
      const now = Date.now();
      if (now - lastTouchEnd <= 280 && e.cancelable) e.preventDefault();
      lastTouchEnd = now;
    };

    const locked = () => main.classList.contains("is-opening-locked");
    let pinRaf = 0;
    const stopPinLoop = () => {
      if (pinRaf) window.cancelAnimationFrame(pinRaf);
      pinRaf = 0;
    };
    const startPinLoop = () => {
      stopPinLoop();
      const tick = () => {
        if (!locked()) {
          pinRaf = 0;
          return;
        }
        if (main.scrollTop !== 0) main.scrollTop = 0;
        pinRaf = window.requestAnimationFrame(tick);
      };
      pinRaf = window.requestAnimationFrame(tick);
    };

    /* Desktop: side margins sit outside the column; forward the wheel so it still scrolls. */
    let wheelLockUntil = 0;
    const onWheel = (e: WheelEvent) => {
      if (locked()) {
        e.preventDefault();
        main.scrollTop = 0;
        startPinLoop();
        return;
      }
      if (e.target instanceof Node && main.contains(e.target)) return;
      if (e.deltaY === 0) return;
      e.preventDefault();
      const now = Date.now();
      if (now < wheelLockUntil) return;
      wheelLockUntil = now + 420;
      main.scrollBy({ top: (e.deltaY > 0 ? 1 : -1) * main.clientHeight, behavior: "smooth" });
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!locked()) return;
      // Block the swipe without toggling overflow (overflow:hidden mid-gesture freezes WebKit).
      if (e.cancelable) e.preventDefault();
      main.scrollTop = 0;
      startPinLoop();
    };
    const onScroll = () => {
      if (locked()) {
        if (main.scrollTop !== 0) main.scrollTop = 0;
        startPinLoop();
      } else stopPinLoop();
    };
    const lockWatcher = new MutationObserver(() => (locked() ? startPinLoop() : stopPinLoop()));
    lockWatcher.observe(main, { attributes: true, attributeFilter: ["class"] });

    const ro = new ResizeObserver(apply);
    ro.observe(root);
    window.addEventListener("resize", apply);
    window.visualViewport?.addEventListener("resize", apply);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    main.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("gesturestart", blockZoom, { passive: false });
    root.addEventListener("gesturechange", blockZoom, { passive: false });
    root.addEventListener("gestureend", blockZoom, { passive: false });
    root.addEventListener("touchend", blockDoubleTapZoom, { passive: false });
    return () => {
      stopPinLoop();
      lockWatcher.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("resize", apply);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("touchmove", onTouchMove);
      main.removeEventListener("scroll", onScroll);
      root.removeEventListener("gesturestart", blockZoom);
      root.removeEventListener("gesturechange", blockZoom);
      root.removeEventListener("gestureend", blockZoom);
      root.removeEventListener("touchend", blockDoubleTapZoom);
    };
  }, [scrollerRef]);

  /*
   * Pages that fit the screen must not become nested scrollports (Android
   * cancels clicks when an overflow:auto page can scroll by a pixel). Dense
   * pages grow instead, so the column keeps the swipe.
   */
  useEffect(() => {
    const main = scrollerRef.current;
    if (!main) return;
    const release = () => {
      main.querySelectorAll(".nc-page.nc-snap").forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        const cls = node.classList;
        if (
          cls.contains("nc-schedule") ||
          cls.contains("nc-farewell") ||
          cls.contains("nc-reveal") ||
          cls.contains("nc-count") ||
          (cls.contains("nc-blessing") && main.getAttribute("data-locale") === "ur")
        ) {
          if (cls.contains("nc-reveal") || cls.contains("nc-count")) {
            node.style.height = "";
            node.style.minHeight = "";
            node.style.maxHeight = "";
            node.style.overflowY = "hidden";
          }
          return;
        }
        if (cls.contains("nc-event")) {
          node.style.overflowY = "hidden";
          return;
        }
        const overflows = node.scrollHeight > node.clientHeight + 4;
        if (overflows) {
          node.style.height = "auto";
          node.style.minHeight = "var(--app-h, 100svh)";
          node.style.maxHeight = "none";
          node.style.overflowY = "visible";
        } else {
          node.style.height = "";
          node.style.minHeight = "";
          node.style.maxHeight = "";
          node.style.overflowY = "hidden";
        }
      });
    };
    release();
    const timers = [250, 900, 2500].map((ms) => window.setTimeout(release, ms));
    window.addEventListener("resize", release);
    void document.fonts?.ready.then(release);
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener("resize", release);
    };
  }, [storyReady, locale, scrollerRef]);

  /* ---------- Music ---------- */

  // If play() lost the gesture race on a cold load, resume on the next gesture.
  useEffect(() => {
    if (!music) return;
    const resume = () => {
      const el = audio.current;
      if (!wantMusic.current || !el || !el.paused) return;
      el.preload = "auto";
      void el
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
    };
    window.addEventListener("pointerdown", resume, { passive: true });
    window.addEventListener("keydown", resume);
    const warm = window.setTimeout(() => {
      if (!wantMusic.current && audio.current) audio.current.preload = "metadata";
    }, 900);
    return () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      window.clearTimeout(warm);
    };
  }, [music]);

  const startMusic = useCallback(() => {
    const el = audio.current;
    if (!el) return;
    wantMusic.current = true;
    el.preload = "auto";
    // Play inside the gesture turn; seeking a cold element first cancels iOS play().
    void el
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        const retry = () => {
          if (!wantMusic.current || !el.paused) return;
          void el
            .play()
            .then(() => setPlaying(true))
            .catch(() => {});
        };
        el.addEventListener("canplay", retry, { once: true });
        try {
          el.load();
        } catch {
          // ignore
        }
      });
  }, []);

  /*
   * One card sings at a time. When this card's music starts it tells every other
   * card on the same site (other iframes, other tabs) to go quiet. The page that
   * embeds it can also send `{ type: "intellate:silence" }` when the phone
   * scrolls out of view, and a hidden tab goes quiet on its own.
   */
  useEffect(() => {
    if (!music) return;
    const el = audio.current;
    if (!el) return;
    const id = Math.random().toString(36).slice(2);
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("intellate-audio") : null;
    const silence = () => {
      wantMusic.current = false;
      if (!el.paused) el.pause();
      setPlaying(false);
    };
    const onPlay = () => {
      channel?.postMessage({ type: "playing", id });
      if (window.parent !== window) window.parent.postMessage({ type: "intellate:card-playing" }, window.location.origin);
    };
    const onChannel = (e: MessageEvent) => {
      if (e.data?.type === "playing" && e.data.id !== id) silence();
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === "intellate:silence") silence();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") silence();
    };
    el.addEventListener("play", onPlay);
    channel?.addEventListener("message", onChannel);
    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      el.removeEventListener("play", onPlay);
      channel?.removeEventListener("message", onChannel);
      channel?.close();
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [music]);

  const toggleMusic = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      wantMusic.current = true;
      el.preload = "auto";
      void el
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
    } else {
      wantMusic.current = false;
      el.pause();
      setPlaying(false);
    }
  };

  const markStoryReady = useCallback(() => setStoryReady(true), []);

  const showBlessing = sections.blessing && Boolean(config.blessing);
  const rootClass = useMemo(() => `noor-card ${fontVariableClasses}${embed ? " is-embed" : ""}`, [embed]);

  return (
    <div ref={rootRef} className={rootClass} style={rootVars(config)} data-design={config.design}>
      <main
        ref={setScroller}
        className="nc-main"
        dir="ltr"
        lang={locale}
        data-locale={locale}
        style={{ background: config.look.colors.page, color: config.look.colors.ink }}
      >
        {music && <audio ref={audio} src={music.src} loop preload="none" />}

        <OpeningStage reducedMotion={reducedMotion} onBegin={startMusic} onStoryReady={markStoryReady} />

        {storyReady && (
          <div style={{ position: "relative", zIndex: 2, width: "100%", background: config.look.colors.page }}>
            <div className="nc-controls">
              {music ? (
                <button type="button" onClick={toggleMusic} aria-label={playing ? t("musicOn") : t("musicOff")} title={music.credit}>
                  {playing ? <Music2 /> : <VolumeX />}
                </button>
              ) : (
                <span className="nc-controls-spacer" />
              )}
              {config.locale.bilingual && (
                <button
                  type="button"
                  className={locale === "en" ? "is-urdu" : undefined}
                  onClick={() => setLocale(locale === "en" ? "ur" : "en")}
                  aria-label={t("switchLanguage")}
                >
                  {locale === "en" ? "اردو" : "EN"}
                </button>
              )}
            </div>

            {layoutOrder(config).map((block) => {
              if (block === "blessing") return showBlessing ? <Blessing key={block} /> : null;
              if (block === "scratch") return sections.scratch ? <ScratchReveal key={block} /> : null;
              if (block === "countdown") return sections.countdown ? <Countdown key={block} /> : null;
              if (block === "farewell")
                return sections.farewell ? (
                  <LazySnap key={block}>
                    <FarewellCard />
                  </LazySnap>
                ) : null;
              const together = config.layout.schedules === "together";
              return (
                <React.Fragment key={block}>
                  {config.events.map((e, i) => (
                    <React.Fragment key={e.id}>
                      {/* Event intros mount with the story so their videos can buffer early. */}
                      <EventCard e={e} index={i} />
                      {!together && sections.schedule && e.schedule.length > 0 && (
                        <LazySnap>
                          <EventSchedule e={e} />
                        </LazySnap>
                      )}
                    </React.Fragment>
                  ))}
                  {together &&
                    sections.schedule &&
                    config.events
                      .filter((e) => e.schedule.length > 0)
                      .map((e) => (
                        <LazySnap key={`${e.id}-schedule`}>
                          <EventSchedule e={e} />
                        </LazySnap>
                      ))}
                </React.Fragment>
              );
            })}

            {/* The closing video is mounted early: lazily mounted it stayed cold and unplayable. */}
            <ClosingStage showRsvpForm={sections.rsvp} />
          </div>
        )}
      </main>
    </div>
  );
}

/** The configured page order, with any missing block appended so nothing disappears by accident. */
function layoutOrder(config: CardConfig): LayoutBlock[] {
  const seen = new Set<LayoutBlock>();
  const out: LayoutBlock[] = [];
  for (const b of [...config.layout.order, ...defaultLayoutOrder]) {
    if (seen.has(b)) continue;
    seen.add(b);
    out.push(b);
  }
  return out;
}

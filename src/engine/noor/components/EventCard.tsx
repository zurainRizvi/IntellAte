"use client";

import React, { useEffect, useRef, useState } from "react";
import { CalendarDays, Map as MapIcon, MapPin } from "lucide-react";
import type { CardEvent } from "@/engine/schema";
import { useCard } from "../context";
import { addEventToCalendar, mapsUrl } from "../calendar";
import { alpha, eventDate, eventTone, isLightInk, mediaUrl } from "../format";
import { Ornament, Page, ScrollDownHint } from "./shared";
import { Ambient } from "./motifs";

/** Seconds into the clip when the glass panel slides up. */
const TEXT_AT = 2.3;
/** Backdrop-only cards: a calmer, shorter reveal. */
const BACKDROP_TEXT_MS = 1100;
const BACKDROP_CUE_MS = 3200;
const BACKDROP_ZOOM_S = 7;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function EventCard({ e, index }: { e: CardEvent; index: number }) {
  const { config, locale, isRtl, t, text, session, scrollerRef } = useCard();
  const look = e.look;
  const version = config.media.version;
  const videoSrc = mediaUrl(look.video, version);
  const posterSrc = mediaUrl(look.poster, version);
  const hasVideo = Boolean(videoSrc);
  const darkScene = isLightInk(look.cardInk);
  const played = () => session.current.playedIntros.has(e.id);

  const freezeLast = look.freezeLastFrame;
  const trimStart = look.trimStart ?? 0;
  const zoomFrom = look.zoomFrom ?? 1;
  const zoomTo = look.zoomTo ?? 1;
  // Backdrop-only cards always get a slow Ken Burns so they never feel static.
  const hasZoom = hasVideo ? zoomFrom !== 1 || zoomTo !== 1 : true;
  const zFrom = hasVideo ? zoomFrom : Math.min(zoomFrom, 1);
  const zTo = hasVideo ? zoomTo : Math.max(zoomTo, 1.08);

  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const failSafeRef = useRef<number | null>(null);
  const textTimerRef = useRef<number | null>(null);
  const scrollCueTimerRef = useRef<number | null>(null);
  const startedRef = useRef(false);
  const finishedRef = useRef(session.current.playedIntros.has(e.id));
  const textRevealedRef = useRef(session.current.playedIntros.has(e.id));

  const [showText, setShowText] = useState(() => {
    if (session.current.playedIntros.has(e.id)) return true;
    if (prefersReducedMotion()) {
      session.current.playedIntros.add(e.id);
      return true;
    }
    return false;
  });
  const [panelIn, setPanelIn] = useState(() => session.current.playedIntros.has(e.id));
  const [videoDone, setVideoDone] = useState(() => session.current.playedIntros.has(e.id));
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomSecs, setZoomSecs] = useState(0);
  const [showScrollCue, setShowScrollCue] = useState(() => session.current.playedIntros.has(e.id));
  const [backdropFailed, setBackdropFailed] = useState(false);

  // Slide the glass up without touching opacity (keeps backdrop blur stable).
  useEffect(() => {
    if (!showText) return;
    let cancelled = false;
    const start = window.setTimeout(() => {
      if (cancelled) return;
      if (prefersReducedMotion()) {
        setPanelIn(true);
        return;
      }
      setPanelIn(false);
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => !cancelled && setPanelIn(true)));
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(start);
    };
  }, [showText]);

  const revealText = (markPlayed = true) => {
    if (!textRevealedRef.current) {
      textRevealedRef.current = true;
      setShowText(true);
    }
    if (markPlayed) session.current.playedIntros.add(e.id);
  };

  const parkOnLastFrame = (video: HTMLVideoElement) => {
    try {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const endAt = Math.max(trimStart, video.duration - 0.08);
        if (Math.abs(video.currentTime - endAt) > 0.12) video.currentTime = endAt;
      }
    } catch {
      // ignore seek errors
    }
    video.pause();
  };

  const finishVideo = (fromNaturalEnd = false) => {
    if (finishedRef.current && fromNaturalEnd) {
      videoRef.current?.pause();
      return;
    }
    finishedRef.current = true;
    if (failSafeRef.current != null) window.clearTimeout(failSafeRef.current);
    if (textTimerRef.current != null) window.clearTimeout(textTimerRef.current);
    failSafeRef.current = null;
    textTimerRef.current = null;
    revealText();
    setVideoDone(true);
    setZoomActive(false);
    const video = videoRef.current;
    if (!video || !freezeLast) return;
    if (fromNaturalEnd) video.pause();
    else parkOnLastFrame(video);
  };

  // Revisit: park on the last frame as the page background.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !played() || !freezeLast) return;
    const park = () => parkOnLastFrame(video);
    if (video.readyState >= 1) park();
    else video.addEventListener("loadedmetadata", park, { once: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once per event card
  }, [e.id]);

  useEffect(() => {
    if (showText && videoDone) return;
    const root = rootRef.current;
    if (!root) return;
    const video = videoRef.current;

    const clearTimers = () => {
      [failSafeRef, textTimerRef, scrollCueTimerRef].forEach((r) => {
        if (r.current != null) window.clearTimeout(r.current);
        r.current = null;
      });
    };
    const prepare = () => {
      if (!video) return;
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
    };

    let zoomStarted = false;
    let timersArmed = false;
    let inView = false;

    const startZoom = (remainingS: number) => {
      if (!hasZoom || zoomStarted) return;
      zoomStarted = true;
      if (prefersReducedMotion()) {
        setZoomSecs(0);
        setZoomActive(true);
        return;
      }
      setZoomSecs(remainingS);
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => setZoomActive(true)));
    };

    const armIntroTimers = () => {
      if (timersArmed || finishedRef.current) return;
      timersArmed = true;
      if (!video) {
        textTimerRef.current = window.setTimeout(() => revealText(true), BACKDROP_TEXT_MS);
        scrollCueTimerRef.current = window.setTimeout(() => setShowScrollCue(true), BACKDROP_CUE_MS);
        failSafeRef.current = window.setTimeout(() => {
          finishedRef.current = true;
          revealText(true);
          setShowScrollCue(true);
        }, BACKDROP_ZOOM_S * 1000);
        startZoom(BACKDROP_ZOOM_S);
        return;
      }
      textTimerRef.current = window.setTimeout(() => revealText(true), Math.round(TEXT_AT * 1000));
      scrollCueTimerRef.current = window.setTimeout(() => setShowScrollCue(true), 5000);
      const playWindowMs = Number.isFinite(video.duration) && video.duration > 0 ? Math.round((video.duration + 1.5) * 1000) : 10000;
      failSafeRef.current = window.setTimeout(() => finishVideo(false), playWindowMs);
      startZoom(
        Number.isFinite(video.duration) && video.duration > video.currentTime ? Math.max(0.35, video.duration - video.currentTime) : 4.5,
      );
    };

    const tryPlay = (retriesLeft = 10) => {
      if (finishedRef.current || !inView || !video) return;
      prepare();
      void video
        .play()
        ?.then(() => {
          armIntroTimers();
          startedRef.current = true;
        })
        .catch(() => {
          if (retriesLeft <= 0) {
            revealText(false);
            setShowScrollCue(true);
            return;
          }
          const retry = () => tryPlay(retriesLeft - 1);
          video.addEventListener("canplay", retry, { once: true });
          video.addEventListener("loadeddata", retry, { once: true });
          window.setTimeout(retry, 300);
        });
    };

    const onTimeUpdate = () => {
      if (!inView || finishedRef.current || !video) return;
      if (video.currentTime >= 0.3) session.current.playedIntros.add(e.id);
      if (video.currentTime >= TEXT_AT) revealText(true);
    };
    const onEnded = () => {
      if (inView) finishVideo(true);
    };
    const onPlaying = () => {
      if (!inView) return;
      armIntroTimers();
      startedRef.current = true;
    };

    const enterView = () => {
      if (finishedRef.current) return;
      inView = true;
      if (video) tryPlay(10);
      else armIntroTimers();
    };
    const leaveView = () => {
      inView = false;
      if (!startedRef.current || !video) return;
      if (video.paused && video.currentTime < 0.25) startedRef.current = false;
    };

    prepare();
    video?.addEventListener("timeupdate", onTimeUpdate);
    video?.addEventListener("ended", onEnded);
    video?.addEventListener("playing", onPlaying);

    // Prefetch nearby: preload only, never play/pause offscreen.
    const warmObserver = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || finishedRef.current || !video) return;
        prepare();
        video.preload = "auto";
      },
      { root: null, rootMargin: "200% 0px", threshold: 0 },
    );
    warmObserver.observe(root);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
          enterView();
          return;
        }
        if (!entry.isIntersecting || entry.intersectionRatio < 0.1) leaveView();
      },
      { root: null, rootMargin: "8% 0px", threshold: [0, 0.1, 0.2, 0.35, 0.5, 0.75] },
    );
    observer.observe(root);

    const pageAligned = () => {
      const rect = root.getBoundingClientRect();
      const viewH = window.innerHeight || 1;
      if (rect.top < viewH * 0.4 && rect.bottom > viewH * 0.5) enterView();
    };
    pageAligned();
    window.requestAnimationFrame(pageAligned);
    const t1 = window.setTimeout(pageAligned, 100);
    const t2 = window.setTimeout(pageAligned, 400);
    const main = scrollerRef.current;
    main?.addEventListener("scroll", pageAligned, { passive: true });

    return () => {
      warmObserver.disconnect();
      observer.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      main?.removeEventListener("scroll", pageAligned);
      video?.removeEventListener("timeupdate", onTimeUpdate);
      video?.removeEventListener("ended", onEnded);
      video?.removeEventListener("playing", onPlaying);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once per event card
  }, [e.id]);

  const mediaScale = !hasZoom ? 1 : videoDone || zoomActive ? zTo : zFrom;
  const mediaTransition = hasZoom && zoomActive && zoomSecs > 0 && !(hasVideo && videoDone) ? `transform ${zoomSecs}s ${hasVideo ? "linear" : "cubic-bezier(0.25, 0.1, 0.25, 1)"}` : "none";

  const date = eventDate(e.date);
  const monthLabel = isRtl ? date.toLocaleString("ur-PK", { month: "long" }) : date.toLocaleString("en-GB", { month: "long" }).toUpperCase();
  const vignette = darkScene
    ? "radial-gradient(ellipse at center, rgba(0,0,0,0.22) 0%, transparent 72%)"
    : "radial-gradient(ellipse at center, rgba(255,250,240,0.18) 0%, transparent 70%)";
  // Dark scenes keep the subject's face/sky clear by sitting the glass lower.
  const lowPanel = hasVideo && darkScene;
  const bottomPad = "max(56px, calc(env(safe-area-inset-bottom, 0px) + 48px))";
  const padX = isRtl ? "20px" : "22px";
  const btnStyle: React.CSSProperties = {
    background: look.buttonBg,
    borderColor: look.buttonBorder,
    color: look.buttonText,
    fontWeight: 600,
    fontSize: isRtl ? 12 : 11,
    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
    minHeight: 38,
    padding: "8px 10px",
    gap: 5,
  };

  return (
    <Page
      className={`nc-event nc-event-${e.kind}`}
      style={{
        background: hasVideo ? look.flower.dark : look.backdrop,
        borderTop: `1px solid ${look.border}`,
        borderBottom: `1px solid ${look.border}`,
        color: look.cardInk,
        position: "relative",
        overflow: "hidden",
        padding: 0,
        touchAction: "pan-y",
      }}
    >
      <div ref={rootRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} aria-hidden />

      <div aria-hidden className="nc-event-media" style={{ position: "absolute", inset: 0, zIndex: 1, overflow: "hidden", pointerEvents: "none", touchAction: "pan-y" }}>
        {/* Zoom only the picture frame inside a clipped stage, never the video node. */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `scale(${mediaScale})`,
            transformOrigin: "center center",
            transition: mediaTransition,
            pointerEvents: "none",
          }}
        >
          {(!hasVideo || backdropFailed) && <div className="nc-event-backdrop" style={{ background: look.backdrop }} />}
          {posterSrc && !backdropFailed && (
            // eslint-disable-next-line @next/next/no-img-element -- full-bleed poster beneath the video
            <img
              src={posterSrc}
              alt=""
              draggable={false}
              onError={() => setBackdropFailed(true)}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center center", pointerEvents: "none" }}
            />
          )}
          {hasVideo && !backdropFailed && (
            <video
              ref={videoRef}
              src={videoSrc}
              poster={posterSrc}
              playsInline
              muted
              preload="auto"
              controls={false}
              disablePictureInPicture
              onError={() => {
                setBackdropFailed(true);
                revealText(false);
                setShowScrollCue(true);
              }}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center center", pointerEvents: "none" }}
            />
          )}
        </div>
      </div>

      {look.scrim && look.scrim !== "transparent" && (
        <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 2, background: look.scrim, pointerEvents: "none" }} />
      )}

      {/* Without footage the motif animates over the backdrop from the start. */}
      {(!hasVideo || backdropFailed) && (
        <div style={{ position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none" }}>
          <Ambient motif={config.look.motif} tone={eventTone(e)} amount={16} palette={[look.cardAccent, look.accent, look.flower.secondary]} />
        </div>
      )}

      {showText && (
        <>
          <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 3, background: vignette, pointerEvents: "none" }} />
          {hasVideo && !backdropFailed && (
            <div style={{ position: "absolute", inset: 0, zIndex: 4, pointerEvents: "none" }}>
              <Ambient motif={config.look.motif} tone={eventTone(e)} amount={16} palette={[look.cardAccent, look.accent, look.flower.secondary]} />
            </div>
          )}
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 5,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: lowPanel ? "flex-start" : "center",
              padding: lowPanel ? `50% ${padX} ${bottomPad}` : `24px ${padX} ${bottomPad}`,
              pointerEvents: "none",
              touchAction: "pan-y",
            }}
          >
            <div
              dir={isRtl ? "rtl" : "ltr"}
              lang={locale}
              style={{
                width: "100%",
                maxWidth: isRtl ? 292 : 300,
                padding: isRtl ? "16px 14px 18px" : "18px 16px 20px",
                borderRadius: 18,
                background: look.panelBg,
                border: `1px solid ${look.panelBorder}`,
                boxShadow: darkScene ? "0 10px 32px rgba(0, 0, 0, 0.28)" : "0 8px 28px rgba(61, 52, 41, 0.1)",
                backdropFilter: "blur(22px) saturate(1.08)",
                WebkitBackdropFilter: "blur(22px) saturate(1.08)",
                isolation: "isolate",
                transform: panelIn ? "translate3d(0, 0, 0)" : "translate3d(0, 72px, 0)",
                transition: "transform 1.35s cubic-bezier(0.22, 0.82, 0.28, 1)",
                willChange: "transform",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                overflowWrap: "anywhere",
                pointerEvents: "auto",
                flexShrink: 1,
                minHeight: 0,
              }}
            >
              <p
                className="nc-eyebrow"
                style={{
                  color: look.cardAccent,
                  letterSpacing: isRtl ? "0.08em" : "0.28em",
                  fontSize: isRtl ? 12 : 11,
                  fontWeight: 700,
                  fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                  width: "100%",
                  textAlign: "center",
                }}
              >
                {config.events.length > 1 ? `0${index + 1}` : text(e.day)}
              </p>
              <h2
                style={{
                  color: look.cardInk,
                  margin: "8px 0 2px",
                  fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
                  fontSize: isRtl ? "clamp(26px, 7vw, 34px)" : "clamp(32px, 8vw, 42px)",
                  fontWeight: 600,
                  lineHeight: isRtl ? 1.55 : 1.08,
                  letterSpacing: isRtl ? "0" : "0.01em",
                  maxWidth: "100%",
                  textAlign: "center",
                }}
              >
                {text(e.name)}
                <em
                  style={{
                    color: look.cardAccent,
                    display: "block",
                    fontSize: isRtl ? "0.55em" : "0.42em",
                    marginTop: 8,
                    fontStyle: isRtl ? "normal" : "italic",
                    fontWeight: isRtl ? 600 : 500,
                    lineHeight: isRtl ? 1.7 : 1.35,
                    letterSpacing: isRtl ? "0" : "0.03em",
                  }}
                >
                  {text(e.subtitle)}
                </em>
              </h2>
              <Ornament color={look.cardAccent} />
              <div className="nc-date" style={{ margin: "12px 0 0", justifyContent: "center", flexWrap: "nowrap", gap: isRtl ? 16 : 12, maxWidth: "100%" }}>
                <strong
                  style={{
                    color: look.cardInk,
                    fontFamily: "var(--nc-display)",
                    fontSize: isRtl ? "clamp(52px, 13vw, 68px)" : "clamp(64px, 15vw, 80px)",
                    lineHeight: 1,
                    fontWeight: 600,
                    display: "block",
                    paddingBottom: 2,
                  }}
                >
                  {date.getDate()}
                </strong>
                <span
                  style={{
                    textAlign: isRtl ? "right" : "left",
                    color: look.cardInkSoft,
                    fontSize: 15,
                    fontWeight: 600,
                    lineHeight: isRtl ? 1.55 : 1.25,
                    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                    maxWidth: isRtl ? 140 : undefined,
                  }}
                >
                  {text(e.day)}
                  <small
                    style={{
                      display: "block",
                      marginTop: 4,
                      letterSpacing: isRtl ? "0.02em" : "0.12em",
                      color: look.cardAccent,
                      fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                      fontSize: isRtl ? 12 : 11,
                      fontWeight: 700,
                      lineHeight: isRtl ? 1.6 : 1.3,
                    }}
                  >
                    {monthLabel} · {date.getFullYear()}
                  </small>
                </span>
              </div>
              <p
                className="nc-event-time"
                style={{
                  color: look.cardAccent,
                  fontFamily: "var(--nc-body)",
                  letterSpacing: "0.04em",
                  lineHeight: 1.4,
                  fontSize: 13,
                  fontWeight: 600,
                  margin: "12px 0 0",
                  maxWidth: "100%",
                  textAlign: "center",
                }}
              >
                <bdi dir="ltr">{e.time}</bdi>
              </p>
              <div
                className="nc-venue"
                style={{
                  color: look.cardInk,
                  fontSize: 14,
                  fontWeight: 600,
                  margin: "6px 0 0",
                  lineHeight: 1.4,
                  maxWidth: "100%",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, justifyContent: "center" }}>
                  <MapPin size={15} color={look.cardAccent} />
                  <span>{e.venue}</span>
                </span>
                {(e.address || e.city) && (
                  <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: look.cardInkSoft, marginTop: 2 }}>
                    {e.address || e.city}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 12, width: "100%" }}>
                <a href={mapsUrl(e)} target="_blank" rel="noreferrer" className="nc-btn" style={btnStyle}>
                  <MapIcon size={13} /> {t("maps")}
                </a>
                <button type="button" className="nc-btn" onClick={() => addEventToCalendar(config, e)} style={btnStyle}>
                  <CalendarDays size={13} /> {t("calendar")}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
      {showScrollCue && (
        <ScrollDownHint
          color={look.cardAccent}
          glow={alpha(look.cardAccent, darkScene ? 55 : 45)}
          style={{ bottom: "max(12px, calc(env(safe-area-inset-bottom, 0px) + 8px))" }}
        />
      )}
    </Page>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { CalendarDays, Map as MapIcon, MapPin } from "lucide-react";
import type { CardEvent } from "@/engine/schema";
import { Scene } from "@/engine/scenes";
import { useCard } from "../context";
import { addEventToCalendar, mapsUrl } from "../calendar";
import { alpha, eventTone, localDigits, longDate, mediaUrl } from "../format";
import { Ambient } from "./motifs";
import { eventStage } from "../legibility";
import { Page, ScrollDownHint, useInView } from "./shared";

/** Backdrop-only windows drift slowly so they never feel static. */
const KEN_BURNS_S = 9;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * One event: the footage (or code scene) plays inside a rounded 16:10 window;
 * every word sits on the solid info panel beneath it. Nothing overlaps media.
 */
export default function EventCard({ e, index }: { e: CardEvent; index: number }) {
  const { config, locale, isRtl, t, text, session } = useCard();
  const look = e.look;
  const version = config.media.version;
  const videoSrc = mediaUrl(look.video, version);
  const posterSrc = mediaUrl(look.poster, version);
  const [mediaFailed, setMediaFailed] = useState(false);
  const hasVideo = Boolean(videoSrc) && !mediaFailed;
  const useScene = config.look.scene !== "video" && !hasVideo;
  const stage = eventStage(look);
  const filmFirst = look.layout === "film-first" && hasVideo;

  const pageRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(pageRef, 0.5);
  const [reduced, setReduced] = useState(false);
  const [seen, setSeen] = useState(() => session.current.playedIntros.has(e.id));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- matchMedia is client-only
    setReduced(prefersReducedMotion());
  }, []);

  // Film-first: the footage plays alone, then the wash and the details arrive.
  const [revealed, setRevealed] = useState(() => !filmFirst || session.current.playedIntros.has(e.id));
  useEffect(() => {
    if (!filmFirst || revealed || !inView) return;
    const id = window.setTimeout(() => setRevealed(true), reduced ? 0 : look.filmHoldMs);
    return () => window.clearTimeout(id);
  }, [filmFirst, revealed, inView, reduced, look.filmHoldMs]);
  const showDetails = !filmFirst || revealed;

  useEffect(() => {
    if (!inView || seen) return;
    session.current.playedIntros.add(e.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first sighting starts the reveal
    setSeen(true);
  }, [inView, seen, e.id, session]);

  // Play once when the page is on screen; park on the last frame afterwards.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.playsInline = true;
    if (!inView) {
      if (!video.paused) video.pause();
      return;
    }
    if (video.dataset.done === "1") return;
    if (reduced && look.freezeLastFrame) {
      const park = () => {
        try {
          if (Number.isFinite(video.duration)) video.currentTime = Math.max(0, video.duration - 0.08);
        } catch {
          // ignore seek errors
        }
      };
      if (video.readyState >= 1) park();
      else video.addEventListener("loadedmetadata", park, { once: true });
      video.dataset.done = "1";
      return;
    }
    try {
      if (look.trimStart && video.currentTime < look.trimStart) video.currentTime = look.trimStart;
    } catch {
      // ignore seek errors
    }
    void video.play()?.catch(() => {
      const retry = () => void video.play()?.catch(() => {});
      video.addEventListener("canplay", retry, { once: true });
    });
  }, [inView, reduced, look.freezeLastFrame, look.trimStart]);

  const zoomFrom = hasVideo ? look.zoomFrom : Math.min(look.zoomFrom, 1);
  const zoomTo = hasVideo ? look.zoomTo : Math.max(look.zoomTo, 1.06);
  const zooming = !reduced && seen && zoomFrom !== zoomTo;
  const mediaStyle: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    transform: `scale(${zooming ? zoomTo : zoomFrom})`,
    transition: zooming ? `transform ${KEN_BURNS_S}s cubic-bezier(0.25, 0.1, 0.25, 1)` : "none",
    transformOrigin: "center",
  };
  const fill: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };

  const ink = look.cardInk;
  const inkSoft = look.cardInkSoft;
  const accent = look.cardAccent;
  const factLine = look.panelBorder;
  const many = config.events.length > 1;
  const eyebrow = many
    ? `${localDigits(String(index + 1).padStart(2, "0"), locale)} / ${localDigits(String(config.events.length).padStart(2, "0"), locale)}`
    : text(e.day);
  const dress = text(e.dressCode);
  const place = [e.address, e.city].filter(Boolean).join(", ");
  const labelStyle: React.CSSProperties = { color: inkSoft, marginBottom: 4 };
  const valueStyle: React.CSSProperties = { color: ink, fontWeight: 600 };
  const btnStyle: React.CSSProperties = {
    background: look.buttonBg,
    borderColor: look.buttonBorder,
    color: look.buttonText,
    flex: "1 1 0",
    minWidth: 0,
    padding: "10px 8px",
    fontSize: 12.5,
    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
  };

  return (
    <Page
      ref={pageRef}
      className={`nc-event nc-event-${e.kind}${seen && showDetails ? " is-in" : ""}${filmFirst ? " nc-event-film" : ""}${filmFirst && revealed ? " is-revealed" : ""}`}
      style={{
        background: stage,
        color: ink,
        padding: "max(64px, calc(env(safe-area-inset-top, 0px) + 56px)) 0 max(52px, calc(env(safe-area-inset-bottom, 0px) + 44px))",
        justifyContent: filmFirst ? "flex-end" : "flex-start",
        gap: 16,
        touchAction: "pan-y",
      }}
    >
      <div
        className={filmFirst ? "nc-event-film-media nc-event-media" : "nc-event-window nc-event-media"}
        aria-hidden
        style={filmFirst ? { background: look.backdrop } : { background: look.backdrop, border: `1px solid ${look.panelBorder}` }}
      >
        <div style={mediaStyle}>
          {useScene && (
            <div className="nc-scene-layer">
              <Scene config={config} slot="event" eventIndex={index} playing={inView} reducedMotion={reduced} />
            </div>
          )}
          {/* Backdrop-only window: the card's motif drifts inside it, never over the panel. */}
          {!useScene && !hasVideo && !posterSrc && (
            <Ambient motif={config.look.motif} tone={eventTone(e)} amount={10} palette={[look.cardAccent, look.accent, look.flower.secondary]} reduce={reduced} />
          )}
          {!useScene && posterSrc && !mediaFailed && (
            // eslint-disable-next-line @next/next/no-img-element -- poster beneath the video inside the window
            <img src={posterSrc} alt="" draggable={false} onError={() => setMediaFailed(true)} style={fill} />
          )}
          {hasVideo && (
            <video controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(e) => e.preventDefault()}
              ref={videoRef}
              src={videoSrc}
              poster={posterSrc}
              playsInline
              muted
              preload="metadata"
              controls={false}
              onEnded={(ev) => {
                ev.currentTarget.dataset.done = "1";
                if (filmFirst) setRevealed(true);
                if (!look.freezeLastFrame) ev.currentTarget.currentTime = 0;
              }}
              onError={() => setMediaFailed(true)}
              style={fill}
            />
          )}
        </div>
      </div>
      {filmFirst && <div className="nc-event-film-wash" aria-hidden style={{ ["--nc-film-stage" as string]: stage }} />}
      {filmFirst && !revealed && (
        <button type="button" className="nc-event-film-skip" aria-label={text(e.name)} onClick={() => setRevealed(true)} />
      )}

      <div
        className="nc-panel nc-event-panel"
        dir={isRtl ? "rtl" : "ltr"}
        lang={locale}
        style={{ background: `linear-gradient(${look.panelBg}, ${look.panelBg}), ${stage}`, borderColor: look.panelBorder, color: ink }}
      >
        <p className="nc-eyebrow nc-rise" style={{ color: accent }}>
          {eyebrow}
        </p>
        <h2 className="nc-rise" style={{ color: ink, margin: "8px 0 4px", ["--nc-rise-delay" as string]: "80ms" }}>
          {text(e.name)}
        </h2>
        <p className="nc-lede nc-rise" style={{ color: accent, ["--nc-rise-delay" as string]: "140ms" }}>
          {text(e.subtitle)}
        </p>

        <div className="nc-event-facts nc-rise" style={{ ["--nc-fact-line" as string]: factLine, ["--nc-rise-delay" as string]: "220ms" }}>
          <div>
            <p className="nc-eyebrow" style={labelStyle}>
              {t("date")}
            </p>
            <p className="nc-caption" style={valueStyle}>
              {longDate(e.date, locale)}
            </p>
            <p className="nc-caption" style={{ color: inkSoft }}>
              {text(e.day)}
            </p>
          </div>
          <div>
            <p className="nc-eyebrow" style={labelStyle}>
              {t("time")}
            </p>
            <p className="nc-caption" style={valueStyle}>
              <bdi dir="ltr">{e.time}</bdi>
            </p>
          </div>
          <div className="nc-fact-wide">
            <p className="nc-eyebrow" style={labelStyle}>
              {t("venue")}
            </p>
            <p className="nc-caption" style={{ ...valueStyle, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <MapPin size={14} color={accent} aria-hidden style={{ flex: "0 0 auto" }} />
              <span>{e.venue}</span>
            </p>
            {place && (
              <p className="nc-caption" style={{ color: inkSoft }}>
                {place}
              </p>
            )}
          </div>
          {dress && (
            <div className="nc-fact-wide">
              <p className="nc-eyebrow" style={labelStyle}>
                {t("dressCode")}
              </p>
              <p className="nc-caption" style={valueStyle}>
                {dress}
              </p>
            </div>
          )}
        </div>

        <div className="nc-rise" style={{ display: "flex", gap: 8, marginTop: 16, width: "100%", ["--nc-rise-delay" as string]: "300ms" }}>
          <a href={mapsUrl(e)} target="_blank" rel="noreferrer" className="nc-btn" style={btnStyle}>
            <MapIcon size={14} aria-hidden /> {t("maps")}
          </a>
          <button type="button" className="nc-btn" onClick={() => addEventToCalendar(config, e)} style={btnStyle}>
            <CalendarDays size={14} aria-hidden /> {t("calendar")}
          </button>
        </div>
      </div>

      {seen && showDetails && <ScrollDownHint color={accent} glow={alpha(accent, 45)} />}
    </Page>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCard } from "../context";
import { alpha, mediaUrl } from "../format";
import { scrimTint } from "../legibility";
import RsvpCard from "./RsvpCard";
import { Ornament, Panel } from "./shared";

/** Keep the intentional ~1.2× close. */
const CLOSING_RATE = 1.2;
/** Pop RSVP while curtains are mid-close (media seconds). */
const RSVP_AT_MEDIA_S = 4.97;
/** Guests must reach RSVP even if the closing clip stalls. */
const RSVP_FAILSAFE_MS = 6500;
/** Code-made close: panels meet, then the form appears. */
const CODE_RSVP_MS = 2300;

/** Closing note when RSVP is switched off. */
function EndNote() {
  const { config, isRtl, t, text } = useCard();
  const { colors } = config.look;
  const secondary = text(config.people.secondary);
  return (
    <Panel dir={isRtl ? "rtl" : "ltr"}>
      <p className="nc-eyebrow" style={{ color: colors.gold }}>
        {config.people.initials}
      </p>
      <h2 style={{ margin: "10px 0 0" }}>
        {text(config.people.primary)}
        {secondary ? <span style={{ color: colors.gold }}> {isRtl ? t("and") : "&"} </span> : null}
        {secondary}
      </h2>
      <Ornament />
      <p className="nc-lede" style={{ color: colors.inkSoft }}>
        {t("closingThanks")}
      </p>
    </Panel>
  );
}

export default function ClosingStage({ showRsvpForm }: { showRsvpForm: boolean }) {
  const { config, session } = useCard();
  const closing = config.media.closing;
  const hasVideo = Boolean(closing?.video);
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const onPage = useRef(false);
  const rsvpOpened = useRef(session.current.closingDone);
  const failSafeRef = useRef<number | null>(null);
  const [showRsvp, setShowRsvp] = useState(session.current.closingDone);
  const [codeClosing, setCodeClosing] = useState(session.current.closingDone);

  const version = config.media.version;
  const videoSrc = mediaUrl(closing?.video, version);
  const posterSrc = mediaUrl(closing?.poster, version);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const s = session.current;

    const clearFailSafe = () => {
      if (failSafeRef.current != null) window.clearTimeout(failSafeRef.current);
      failSafeRef.current = null;
    };
    const openRsvp = () => {
      if (rsvpOpened.current) return;
      rsvpOpened.current = true;
      s.closingDone = true;
      clearFailSafe();
      setShowRsvp(true);
    };
    const armFailSafe = (ms: number) => {
      clearFailSafe();
      failSafeRef.current = window.setTimeout(() => {
        if (onPage.current) openRsvp();
      }, ms);
    };

    const prepareVideo = (video: HTMLVideoElement) => {
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.preload = "auto";
      video.playbackRate = CLOSING_RATE;
      video.defaultPlaybackRate = CLOSING_RATE;
    };
    const holdRate = (video: HTMLVideoElement) => {
      if (Math.abs(video.playbackRate - CLOSING_RATE) > 0.01) video.playbackRate = CLOSING_RATE;
    };
    const parkLastFrame = (video: HTMLVideoElement) => {
      try {
        if (Number.isFinite(video.duration) && video.duration > 0) video.currentTime = Math.max(0, video.duration - 0.05);
      } catch {
        // ignore
      }
      video.pause();
    };
    const attemptPlay = (video: HTMLVideoElement, retriesLeft: number) => {
      if (!onPage.current || s.closingDone) return;
      prepareVideo(video);
      void video
        .play()
        ?.then(() => holdRate(video))
        .catch(() => {
          if (!onPage.current || s.closingDone) return;
          if (retriesLeft <= 0) {
            window.setTimeout(() => {
              if (onPage.current && video.paused && !s.closingDone) attemptPlay(video, 4);
            }, 800);
            return;
          }
          const retry = () => attemptPlay(video, retriesLeft - 1);
          video.addEventListener("canplay", retry, { once: true });
          video.addEventListener("loadeddata", retry, { once: true });
          window.setTimeout(retry, 350);
        });
    };

    const startClosing = () => {
      if (onPage.current) return;
      onPage.current = true;
      const video = videoRef.current;
      if (s.closingDone) {
        rsvpOpened.current = true;
        setShowRsvp(true);
        setCodeClosing(true);
        if (video) parkLastFrame(video);
        return;
      }
      rsvpOpened.current = false;
      setShowRsvp(false);
      if (!video) {
        setCodeClosing(true);
        armFailSafe(CODE_RSVP_MS);
        return;
      }
      prepareVideo(video);
      try {
        if (video.readyState >= 1 && video.currentTime > 0.05) video.currentTime = 0;
      } catch {
        // ignore seek errors
      }
      armFailSafe(RSVP_FAILSAFE_MS);
      attemptPlay(video, 8);
    };

    const videoEl = videoRef.current;
    const onRate = () => videoEl && holdRate(videoEl);
    const onTimeUpdate = () => {
      if (!videoEl || !onPage.current || rsvpOpened.current) return;
      if (videoEl.currentTime >= RSVP_AT_MEDIA_S) openRsvp();
    };
    const onError = () => openRsvp();
    videoEl?.addEventListener("playing", onRate);
    videoEl?.addEventListener("ratechange", onRate);
    videoEl?.addEventListener("timeupdate", onTimeUpdate);
    videoEl?.addEventListener("error", onError);

    const warmObserver = new IntersectionObserver(
      (entries) => {
        const video = videoRef.current;
        if (!entries[0]?.isIntersecting || !video || onPage.current || s.closingDone) return;
        prepareVideo(video);
      },
      { root: null, rootMargin: "140% 0px", threshold: 0 },
    );
    warmObserver.observe(el);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
          startClosing();
          return;
        }
        if (!entry.isIntersecting || entry.intersectionRatio < 0.12) {
          if (!onPage.current) return;
          onPage.current = false;
          clearFailSafe();
          const video = videoRef.current;
          if (rsvpOpened.current || s.closingDone) {
            s.closingDone = true;
            setShowRsvp(true);
            if (video) parkLastFrame(video);
            return;
          }
          if (video) video.pause();
          else setCodeClosing(false);
        }
      },
      { root: null, rootMargin: "35% 0px", threshold: [0, 0.12, 0.2, 0.35, 0.5, 0.7] },
    );
    observer.observe(el);

    const boot = () => {
      const rect = el.getBoundingClientRect();
      const viewH = window.innerHeight;
      if (rect.top < viewH * 0.9 && rect.bottom > viewH * 0.1) startClosing();
    };
    boot();
    const raf = window.requestAnimationFrame(boot);
    const t = window.setTimeout(boot, 150);

    return () => {
      warmObserver.disconnect();
      observer.disconnect();
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
      videoEl?.removeEventListener("playing", onRate);
      videoEl?.removeEventListener("ratechange", onRate);
      videoEl?.removeEventListener("timeupdate", onTimeUpdate);
      videoEl?.removeEventListener("error", onError);
      clearFailSafe();
    };
  }, [videoSrc, session]);

  return (
    <section
      ref={sectionRef}
      className="nc-closing nc-snap"
      style={{ position: "relative", width: "100%", overflow: "hidden", background: hasVideo ? config.look.colors.ink : config.look.colors.page }}
    >
      {hasVideo ? (
        <video controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(e) => e.preventDefault()}
          ref={videoRef}
          src={videoSrc}
          poster={posterSrc}
          playsInline
          muted
          preload="auto"
          controls={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
        />
      ) : (
        <div className={`nc-code-close${codeClosing ? " is-closing" : ""}`} aria-hidden style={{ position: "absolute", inset: 0, ...(posterSrc ? { background: `center / cover no-repeat url("${posterSrc}")` } : {}) }}>
          <span className="nc-code-door" />
          <span className="nc-code-door" />
        </div>
      )}

      <AnimatePresence>
        {showRsvp && (
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 3,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "max(14px, env(safe-area-inset-top, 0px)) 14px max(14px, env(safe-area-inset-bottom, 0px))",
              // Footage behind the form is dimmed by the card's scrim.
              background: hasVideo ? alpha(scrimTint(config), Math.round(config.look.scrim * 100)) : "transparent",
              overflowY: "auto",
            }}
          >
            {showRsvpForm ? <RsvpCard /> : <EndNote />}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

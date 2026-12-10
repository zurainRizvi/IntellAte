"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCard } from "../context";
import { flowerTone, mediaUrl } from "../format";
import { Ornament, ScrollDownHint } from "./shared";
import { Ambient } from "./motifs";
import { EntranceSlot } from "./EntranceSlot";

type Phase = "awaitingTap" | "curtain" | "hero";

/**
 * Overlay schedule (ms), armed from the first painted opening frame so a slow
 * decode can't desync the host line and names from the video.
 */
const VIDEO_TIMING = { inviteIn: 3000, inviteOut: 7000, heroIn: 8000 };
/** The code-made reveal has no footage to wait for, so it runs a little tighter. */
const CODE_TIMING = { inviteIn: 1500, inviteOut: 5200, heroIn: 5800 };
const SEAL_LIFT_MS = 1180;

type Props = {
  reducedMotion: boolean;
  /** Runs inside the opening gesture (music may start here). */
  onBegin: () => void;
  /** Safe to mount the light pages below the opening. */
  onStoryReady: () => void;
};

export default function OpeningStage({ reducedMotion, onBegin, onStoryReady }: Props) {
  const { config, locale, isRtl, text, scrollerRef } = useCard();
  const { colors } = config.look;
  const opening = config.media.opening;
  const hasVideo = Boolean(opening?.video);
  const timing = hasVideo ? VIDEO_TIMING : CODE_TIMING;

  const curtainRef = useRef<HTMLVideoElement>(null);
  const beganRef = useRef(false);
  const heroReadyRef = useRef(false);
  const storyNotified = useRef(false);
  const overlaysScheduledRef = useRef(false);
  const phaseRef = useRef<Phase>("awaitingTap");
  const timersRef = useRef<number[]>([]);
  const playRetryTimerRef = useRef<number | null>(null);
  const videoPaintedRef = useRef(false);
  const onBeginRef = useRef(onBegin);
  const onStoryReadyRef = useRef(onStoryReady);

  const [phase, setPhase] = useState<Phase>("awaitingTap");
  const [entranceMounted, setEntranceMounted] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [showHeroCard, setShowHeroCard] = useState(false);
  const [videoPainted, setVideoPainted] = useState(false);
  const [scrollCueReady, setScrollCueReady] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);

  const version = config.media.version;
  const curtainSrc = mediaUrl(opening?.video, version);
  const posterSrc = mediaUrl(opening?.poster, version);
  const showHero = showHeroCard || phase === "hero";
  const stageBg = hasVideo ? colors.ink : colors.page;

  useEffect(() => {
    onBeginRef.current = onBegin;
    onStoryReadyRef.current = onStoryReady;
  });

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const setScrollLocked = useCallback(
    (locked: boolean) => {
      const main = scrollerRef.current;
      if (!main) return;
      if (locked) {
        main.classList.add("is-opening-locked");
        main.scrollTop = 0;
        return;
      }
      main.classList.remove("is-opening-locked");
      // After prevented touchmoves, nudge the scrollport so the first swipe works on WebKit.
      const top = main.scrollTop;
      requestAnimationFrame(() => {
        main.scrollTop = top + 1;
        main.scrollTop = top;
        requestAnimationFrame(() => {
          main.scrollTop = top;
        });
      });
    },
    [scrollerRef],
  );

  const notifyStory = useCallback(() => {
    if (storyNotified.current) return;
    storyNotified.current = true;
    onStoryReadyRef.current();
  }, []);

  const advanceToCurtain = useCallback(() => {
    notifyStory();
    setEntranceMounted(false);
    if (phaseRef.current !== "awaitingTap") return;
    phaseRef.current = "curtain";
    setPhase("curtain");
  }, [notifyStory]);

  const revealHero = useCallback(() => {
    setShowInvite(false);
    setShowHeroCard(true);
    phaseRef.current = "hero";
    setPhase("hero");
    setScrollCueReady(true);
    setScrollLocked(false);
    heroReadyRef.current = true;
  }, [setScrollLocked]);

  const scheduleOverlays = useCallback(() => {
    if (overlaysScheduledRef.current) return;
    overlaysScheduledRef.current = true;
    timersRef.current.push(
      window.setTimeout(() => setShowInvite(true), timing.inviteIn),
      window.setTimeout(() => setShowInvite(false), timing.inviteOut),
      window.setTimeout(() => revealHero(), timing.heroIn),
    );
  }, [revealHero, timing]);

  /** Only lift the poster once a real frame near t=0 is on screen (avoids a black flash). */
  const markVideoPainted = useCallback(() => {
    if (videoPaintedRef.current) return;
    const video = curtainRef.current;
    if (!video || video.readyState < 2 || video.ended) return;
    if (Number.isFinite(video.duration) && video.duration > 1 && video.currentTime > 0.85) return;
    videoPaintedRef.current = true;
    if (playRetryTimerRef.current != null) {
      window.clearTimeout(playRetryTimerRef.current);
      playRetryTimerRef.current = null;
    }
    notifyStory();
    scheduleOverlays();
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => setVideoPainted(true)));
  }, [notifyStory, scheduleOverlays]);

  useEffect(
    () => () => {
      clearTimers();
      if (playRetryTimerRef.current != null) window.clearTimeout(playRetryTimerRef.current);
      setScrollLocked(false);
    },
    [setScrollLocked],
  );

  const prepareCurtain = (video: HTMLVideoElement) => {
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
  };

  const attachCurtain = useCallback((node: HTMLVideoElement | null) => {
    curtainRef.current = node;
    if (node) prepareCurtain(node);
  }, []);

  const playCurtainNow = () => {
    const video = curtainRef.current;
    if (!video) return;
    prepareCurtain(video);
    let tries = 0;

    const runPlay = () => {
      if (videoPaintedRef.current || !beganRef.current) return;
      prepareCurtain(video);
      void video
        .play()
        ?.then(() => {
          try {
            if (
              video.ended ||
              (Number.isFinite(video.duration) &&
                video.duration > 0 &&
                video.currentTime >= Math.min(0.85, Math.max(0.2, video.duration * 0.15)))
            ) {
              video.currentTime = 0;
              void video.play()?.catch(() => {});
              return;
            }
          } catch {
            // ignore seek errors
          }
          markVideoPainted();
          if (!videoPaintedRef.current && tries < 30) {
            tries += 1;
            if (playRetryTimerRef.current != null) window.clearTimeout(playRetryTimerRef.current);
            playRetryTimerRef.current = window.setTimeout(runPlay, 280);
          }
        })
        .catch(() => {
          tries += 1;
          if (tries > 30) return;
          const retry = () => attemptFromStart();
          video.addEventListener("canplay", retry, { once: true });
          video.addEventListener("loadeddata", retry, { once: true });
          if (playRetryTimerRef.current != null) window.clearTimeout(playRetryTimerRef.current);
          playRetryTimerRef.current = window.setTimeout(retry, 280);
        });
    };

    const attemptFromStart = () => {
      if (videoPaintedRef.current || !beganRef.current) return;
      prepareCurtain(video);
      let needsSeek = false;
      try {
        if (video.readyState >= 1 && (video.ended || video.currentTime > 0.04)) {
          needsSeek = true;
          video.pause();
          video.currentTime = 0;
        }
      } catch {
        needsSeek = false;
      }
      if (needsSeek) {
        const afterSeek = () => {
          video.removeEventListener("seeked", afterSeek);
          runPlay();
        };
        video.addEventListener("seeked", afterSeek);
        window.setTimeout(afterSeek, 380);
        return;
      }
      runPlay();
    };

    attemptFromStart();
  };

  /** Runs in the entrance gesture (same turn) so iOS allows video + music. */
  const beginFromGesture = () => {
    if (beganRef.current) return;
    beganRef.current = true;
    setScrollLocked(true);
    notifyStory();
    try {
      onBeginRef.current();
    } catch {
      // A failed music start must not cancel the opening.
    }
    setShowInvite(false);
    setShowHeroCard(false);
    setScrollCueReady(false);
    overlaysScheduledRef.current = false;
    clearTimers();

    if (hasVideo) {
      playCurtainNow();
      timersRef.current.push(
        window.setTimeout(() => advanceToCurtain(), SEAL_LIFT_MS + 1200),
        // If paint never arrives (stuck decode), still run host / names on the wall clock.
        window.setTimeout(() => {
          if (!overlaysScheduledRef.current) scheduleOverlays();
        }, 1400),
      );
    } else {
      setCodeOpen(true);
      scheduleOverlays();
      timersRef.current.push(window.setTimeout(() => advanceToCurtain(), SEAL_LIFT_MS + 1200));
    }
    // Never leave the page scroll-locked.
    timersRef.current.push(
      window.setTimeout(() => {
        if (phaseRef.current !== "hero") revealHero();
        else setScrollLocked(false);
      }, timing.heroIn + 2800),
    );
  };

  /** Entrance finished its exit: lift it as soon as the opening is painting. */
  const onEntranceDone = () => {
    if (!hasVideo || videoPaintedRef.current) {
      advanceToCurtain();
      return;
    }
    const video = curtainRef.current;
    const finish = () => advanceToCurtain();
    if (video) {
      video.addEventListener("playing", finish, { once: true });
      video.addEventListener("timeupdate", finish, { once: true });
    }
    timersRef.current.push(window.setTimeout(finish, 900));
  };

  const hostLine = text(config.host.line);
  const ampAt = hostLine.indexOf(" & ");
  const families = text(config.host.families);
  const primary = text(config.people.primary);
  const secondary = text(config.people.secondary);
  const heroTone = flowerTone(config.look.blessingFlower);

  return (
    <section
      className="nc-opening nc-snap"
      style={{
        position: "relative",
        width: "100%",
        background: stageBg,
        touchAction: showHero ? "pan-y" : "none",
      }}
    >
      {hasVideo ? (
        <>
          <video
            ref={attachCurtain}
            src={curtainSrc}
            poster={posterSrc}
            playsInline
            muted
            preload="auto"
            controls={false}
            disablePictureInPicture
            onPlaying={markVideoPainted}
            onTimeUpdate={markVideoPainted}
            onEnded={() => {
              if (beganRef.current) revealHero();
            }}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              zIndex: 0,
              pointerEvents: "none",
              background: stageBg,
            }}
          />
          {posterSrc && (
            // eslint-disable-next-line @next/next/no-img-element -- full-bleed poster must swap in sync with the video frame
            <img
              src={posterSrc}
              alt=""
              aria-hidden
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                zIndex: 1,
                pointerEvents: "none",
                opacity: videoPainted ? 0 : 1,
                transition: videoPainted ? "opacity 420ms ease" : "none",
                background: stageBg,
              }}
            />
          )}
        </>
      ) : (
        <div className={`nc-code-open${codeOpen ? " is-open" : ""}`} aria-hidden style={{ position: "absolute", inset: 0, zIndex: 0 }}>
          <div className="nc-code-doors">
            <span className="nc-code-door" />
            <span className="nc-code-door" />
          </div>
          {config.people.initials && <div className="nc-monogram">{config.people.initials}</div>}
        </div>
      )}

      <AnimatePresence>
        {showInvite && !showHero && (
          <motion.div
            key="invite"
            className={`nc-invite${hasVideo ? "" : " is-code"}`}
            // Over video the band sits at the top of the frame (as the original); the code-made
            // reveal centres it beneath the monogram.
            style={hasVideo ? undefined : { position: "absolute", inset: 0, zIndex: 4, paddingTop: "18%" }}
            dir={isRtl ? "rtl" : "ltr"}
            lang={locale}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="nc-invite-host">
              {ampAt > 0 ? (
                <>
                  {hostLine.slice(0, ampAt)} <b className="nc-invite-amp">&amp;</b> {hostLine.slice(ampAt + 3)}
                </>
              ) : (
                hostLine
              )}
            </p>
            {config.host.subline && <p className="nc-invite-body">{text(config.host.subline)}</p>}
          </motion.div>
        )}
      </AnimatePresence>

      {entranceMounted && (
        <div className="nc-entrance-layer" style={{ position: "absolute", inset: 0, zIndex: 30 }}>
          <EntranceSlot reducedMotion={reducedMotion} onOpen={beginFromGesture} onDone={onEntranceDone} />
        </div>
      )}

      <AnimatePresence>
        {showHero && (
          <motion.div
            key="sky"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none" }}
          >
            <Ambient motif={config.look.motif} tone={heroTone} amount={28} withBirds reduce={reducedMotion} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showHero && (
          <motion.div
            key="hero"
            initial={{ y: 80 }}
            animate={{ y: 0 }}
            transition={{ duration: 1.25, ease: [0.22, 0.82, 0.28, 1] }}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: "max(88px, calc(env(safe-area-inset-bottom, 0px) + 14vh))",
              zIndex: 5,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              padding: "0 22px",
              pointerEvents: "none",
            }}
          >
            {/* Glass stays at opacity 1: fading backdrop-filter causes a clear→blur glitch. */}
            <div
              style={{
                width: "100%",
                maxWidth: "420px",
                background: colors.creamGlass,
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                isolation: "isolate",
                border: `1px solid ${colors.goldLine}`,
                borderRadius: "24px",
                padding: "28px 22px 24px",
                boxShadow: hasVideo ? "0 20px 50px rgba(0,0,0,0.35)" : config.look.shadow,
                textAlign: "center",
                color: colors.ink,
                transform: "translateZ(0)",
              }}
            >
              {families && (
                <p
                  className="nc-eyebrow"
                  style={{
                    color: colors.gold,
                    marginBottom: 10,
                    letterSpacing: isRtl ? "0.04em" : "0.28em",
                    fontSize: isRtl ? 14 : 11,
                    lineHeight: isRtl ? 1.75 : undefined,
                    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                    paddingTop: isRtl ? 4 : 0,
                  }}
                >
                  {families}
                </p>
              )}
              <h1
                dir="ltr"
                lang={locale}
                style={{
                  margin: "4px 0 14px",
                  color: colors.ink,
                  fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
                  fontWeight: 500,
                  fontSize: isRtl ? "clamp(34px, 9.5vw, 46px)" : "clamp(40px, 11vw, 52px)",
                  lineHeight: isRtl ? 1.45 : 1.05,
                  paddingTop: isRtl ? 6 : 0,
                  overflow: "visible",
                }}
              >
                <motion.em
                  style={{ fontStyle: isRtl ? "normal" : "italic", display: "inline-block" }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.55 }}
                >
                  {primary}
                </motion.em>
                {secondary && (
                  <>
                    <motion.b
                      style={{ color: colors.gold, fontWeight: 500, margin: "0 10px", display: "inline-block" }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.35, duration: 0.4 }}
                    >
                      &amp;
                    </motion.b>
                    <motion.em
                      style={{ fontStyle: isRtl ? "normal" : "italic", display: "inline-block" }}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5, duration: 0.55 }}
                    >
                      {secondary}
                    </motion.em>
                  </>
                )}
              </h1>
              <Ornament />
              <p
                dir={isRtl ? "rtl" : "ltr"}
                style={{
                  margin: "10px 0 0",
                  color: colors.inkSoft,
                  fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
                  fontSize: isRtl ? 18 : 20,
                  letterSpacing: isRtl ? 0 : "0.04em",
                  lineHeight: isRtl ? 1.7 : undefined,
                  paddingTop: isRtl ? 2 : 0,
                }}
              >
                {text(config.headline)}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showHero && scrollCueReady && (
          <motion.div
            key="scroll-hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.55 }}
            style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 5, pointerEvents: "none" }}
          >
            <ScrollDownHint
              color={hasVideo ? "rgba(255, 248, 232, 0.95)" : colors.gold}
              glow={hasVideo ? "rgba(224, 192, 117, 0.85)" : colors.goldLine}
              style={{ pointerEvents: "auto" }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

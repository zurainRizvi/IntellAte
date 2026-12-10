"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useCard } from "../context";
import { alpha, blushTone, eventDate, localDigits, mix, monthName } from "../format";
import { scratchTablet } from "../legibility";
import { DEFAULT_TEXTURE, SHAPES, SHIMMER_TEXTURES, coverPalette, type PaintOptions } from "../scratch";
import type { UiKey } from "../i18n";
import { Ornament, Panel, ScrollDownHint } from "./shared";
import { Ambient } from "./motifs";
import { CrackCover, EraseCover, PeelCover, SlideCover, type CoverProps } from "./scratch-covers";

const COPY: Record<string, { title: UiKey; foil: UiKey; hint: UiKey }> = {
  scratch: { title: "scratchTitle", foil: "scratchFoil", hint: "scratchFoilHint" },
  rub: { title: "rubTitle", foil: "rubFoil", hint: "scratchFoilHint" },
  frost: { title: "frostTitle", foil: "frostFoil", hint: "scratchFoilHint" },
  peel: { title: "peelTitle", foil: "peelFoil", hint: "peelHint" },
  crack: { title: "crackTitle", foil: "crackFoil", hint: "crackHint" },
  slide: { title: "slideTitle", foil: "slideFoil", hint: "scratchFoilHint" },
};

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);
  return reduced;
}

export default function ScratchReveal() {
  const { config, locale, isRtl, t, text, scrollerRef } = useCard();
  const { colors } = config.look;
  const events = config.events;
  const single = events.length === 1;
  const pink = {
    main: colors.blush,
    soft: colors.blushSoft,
    deep: colors.blushDeep,
    line: colors.blushLine,
  };
  const foil = config.look.scratch.foil ?? config.look.scratchFoil;
  const clipId = `nc-scratch-clip-${useId().replace(/:/g, "")}`;

  const scratch = config.look.scratch;
  const method = scratch.method;
  const shapeSpec = SHAPES[scratch.shape];
  const texture = scratch.texture ?? DEFAULT_TEXTURE[method];
  const copy =
    method === "rub" && texture !== "petals"
      ? ["brushed", "foil", "glitter"].includes(texture)
        ? { title: "polishTitle" as UiKey, foil: "polishFoil" as UiKey, hint: "scratchFoilHint" as UiKey }
        : { ...COPY.rub, foil: "rubFoilPlain" as UiKey }
      : COPY[method];
  const reduced = useReducedMotion();

  const cardRef = useRef<HTMLElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const fxRef = useRef<HTMLDivElement | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const hasTriggered = useRef(false);
  const revealedRef = useRef(false);
  const lockedScrollTop = useRef(0);
  const unlockTimerRef = useRef<number | null>(null);

  const unlockMainScroll = useCallback(() => {
    const main = scrollerRef.current;
    if (!main) return;
    main.classList.remove("is-snap-paused");
    main.style.removeProperty("overflow-y");
  }, [scrollerRef]);

  const lockMainScroll = useCallback(() => {
    const main = scrollerRef.current;
    if (!main) return;
    lockedScrollTop.current = main.scrollTop;
    main.classList.add("is-snap-paused");
    main.style.overflowY = "hidden";
    main.scrollTop = lockedScrollTop.current;
  }, [scrollerRef]);

  const celebrate = useCallback(async () => {
    if (hasTriggered.current) return;
    hasTriggered.current = true;
    revealedRef.current = true;

    const main = scrollerRef.current;
    const card = cardRef.current;
    const lockedTop = main?.scrollTop ?? lockedScrollTop.current;
    lockMainScroll();
    setShowHint(false);
    setIsRevealed(true);

    const pin = () => {
      if (!main) return;
      main.scrollTop = lockedTop;
      if (card) {
        const top = main.scrollTop + card.getBoundingClientRect().top - main.getBoundingClientRect().top;
        main.scrollTop = top;
      }
    };
    pin();
    requestAnimationFrame(() => {
      pin();
      requestAnimationFrame(pin);
    });
    window.setTimeout(pin, 50);
    window.setTimeout(pin, 160);

    if (unlockTimerRef.current != null) window.clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = window.setTimeout(() => {
      pin();
      unlockMainScroll();
      pin();
      unlockTimerRef.current = null;
    }, 380);
    window.setTimeout(() => unlockMainScroll(), 900);

    try {
      const confetti = (await import("canvas-confetti")).default;
      const isMobile = window.innerWidth < 640;
      const palette = [pink.main, pink.soft, "#FFFFFF", foil, colors.goldSoft, pink.deep];
      confetti({
        particleCount: isMobile ? 70 : 120,
        spread: 78,
        origin: { y: 0.62 },
        colors: palette,
        disableForReducedMotion: true,
      });
      window.setTimeout(() => {
        confetti({
          particleCount: isMobile ? 40 : 70,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.7 },
          colors: [pink.soft, "#FFF8EE", foil],
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: isMobile ? 40 : 70,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.7 },
          colors: [pink.main, "#FFFFFF", pink.deep],
          disableForReducedMotion: true,
        });
      }, 180);
    } catch {
      // ignore
    }
  }, [lockMainScroll, unlockMainScroll, scrollerRef, pink.main, pink.soft, pink.deep, foil, colors.goldSoft]);

  useEffect(
    () => () => {
      if (unlockTimerRef.current != null) window.clearTimeout(unlockTimerRef.current);
      unlockMainScroll();
    },
    [unlockMainScroll],
  );

  const paintOpts = useMemo<PaintOptions>(
    () => ({
      texture,
      shape: scratch.shape,
      palette: coverPalette(config.look),
      label: t(copy.foil),
      hint: t(copy.hint),
      isRtl,
    }),
    [texture, scratch.shape, config.look, t, copy.foil, copy.hint, isRtl],
  );

  const onCoverStart = useCallback(() => {
    setShowHint(false);
    lockMainScroll();
  }, [lockMainScroll]);
  const onCoverEnd = useCallback(() => {
    if (!revealedRef.current) unlockMainScroll();
  }, [unlockMainScroll]);
  const onCoverDone = useCallback(() => void celebrate(), [celebrate]);

  const coverProps: CoverProps = {
    surfaceRef,
    fxRef,
    shape: scratch.shape,
    paint: paintOpts,
    reduced,
    isRtl,
    onStart: onCoverStart,
    onEnd: onCoverEnd,
    onDone: onCoverDone,
  };

  const renderCover = () => {
    switch (method) {
      case "peel":
        return <PeelCover {...coverProps} />;
      case "crack":
        return <CrackCover {...coverProps} />;
      case "slide":
        return <SlideCover {...coverProps} label={t(copy.foil)} />;
      default:
        return <EraseCover {...coverProps} method={method} />;
    }
  };
  const erases = method === "scratch" || method === "rub" || method === "frost";

  const monthYear = text(config.monthYear);
  const many = events.length > 3;
  const rtlFont = isRtl ? "var(--nc-rtl)" : undefined;
  const displayFont = isRtl ? "var(--nc-rtl)" : "var(--nc-display)";

  /** Single-event tablet: one big date instead of a list. */
  const renderSingle = () => {
    const e = events[0];
    const d = eventDate(e.date);
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 2,
        }}
      >
        <p
          style={{
            margin: 0,
            fontFamily: displayFont,
            fontSize: isRtl ? 19 : 22,
            fontWeight: 600,
            color: colors.ink,
            lineHeight: 1.2,
          }}
        >
          {text(e.name)}
        </p>
        <p
          style={{
            margin: 0,
            fontFamily: "var(--nc-display)",
            fontSize: 54,
            lineHeight: 1,
            fontWeight: 600,
            color: colors.ink,
          }}
        >
          {localDigits(d.getDate(), locale)}
        </p>
        <p
          style={{
            margin: 0,
            fontSize: isRtl ? 12 : 10,
            letterSpacing: isRtl ? "0.02em" : "0.14em",
            color: e.look.accent,
            fontWeight: 600,
            fontFamily: rtlFont,
            textTransform: isRtl ? "none" : "uppercase",
          }}
        >
          {text(e.day)} · {monthName(e.date, locale)}
        </p>
      </div>
    );
  };

  const renderList = () => (
    <div
      style={{
        width: "100%",
        maxWidth: 210,
        display: "flex",
        flexDirection: "column",
        gap: many ? 3 : isRtl ? 6 : 7,
        justifyContent: "center",
      }}
    >
      {events.map((e, index) => {
        const d = eventDate(e.date);
        return (
          <React.Fragment key={e.id}>
            {index > 0 ? (
              <div
                aria-hidden
                style={{
                  height: 1,
                  margin: "1px 18px",
                  background: alpha(pink.main, 28),
                }}
              />
            ) : null}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isRtl ? "auto 1fr" : "1fr auto",
                alignItems: "center",
                gap: isRtl ? 12 : 10,
                textAlign: isRtl ? "right" : "left",
                direction: isRtl ? "rtl" : "ltr",
              }}
            >
              <div style={{ minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontFamily: displayFont,
                    fontSize: many ? (isRtl ? 14 : 16) : isRtl ? 17 : 20,
                    lineHeight: 1.15,
                    fontWeight: 600,
                    color: colors.ink,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {text(e.name)}
                </p>
                <p
                  style={{
                    margin: isRtl ? "2px 0 0" : "1px 0 0",
                    fontSize: isRtl ? 12 : many ? 9 : 10,
                    letterSpacing: isRtl ? "0.02em" : "0.12em",
                    color: e.look.accent,
                    fontWeight: 600,
                    fontFamily: rtlFont,
                    textTransform: isRtl ? "none" : "uppercase",
                  }}
                >
                  {text(e.day)}
                </p>
              </div>
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--nc-display)",
                  fontSize: many ? (isRtl ? 19 : 22) : isRtl ? 24 : 28,
                  lineHeight: 1,
                  fontWeight: 600,
                  color: colors.ink,
                  letterSpacing: "0.02em",
                  whiteSpace: "nowrap",
                  display: "inline-flex",
                  alignItems: "baseline",
                  gap: 6,
                }}
              >
                {isRtl ? (
                  <>
                    <span
                      style={{
                        fontSize: 14,
                        color: colors.inkSoft,
                        fontFamily: "var(--nc-rtl)",
                      }}
                    >
                      {monthName(e.date, "ur")}
                    </span>
                    <span>{d.getDate()}</span>
                  </>
                ) : (
                  <>
                    {d.getDate()}
                    <span
                      style={{
                        fontSize: 13,
                        letterSpacing: "0.1em",
                        color: colors.inkSoft,
                      }}
                    >
                      {monthName(e.date, "en", "short").toUpperCase()}
                    </span>
                  </>
                )}
              </p>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );

  const [boxW, boxH0] = single ? shapeSpec.size.single : shapeSpec.size.list;
  const boxH = many ? `calc(${boxH0} + 40px)` : boxH0;
  const outline = mix(colors.goldSoft, colors.gold, 55);

  return (
    <section
      ref={cardRef}
      className="nc-page nc-snap nc-reveal"
      style={{
        width: "100%",
        margin: 0,
        backgroundColor: colors.pageDeep,
        color: colors.ink,
        textAlign: "center",
        padding: 0,
        position: "relative",
        overflow: "hidden",
        justifyContent: "flex-start",
      }}
    >
      {/* Art lives on a fixed page-sized layer so EN↔UR reflow cannot resample it. */}
      <div
        aria-hidden
        className="nc-reveal-backdrop"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          background: config.look.scratchBg,
          pointerEvents: "none",
        }}
      />
      <Ambient motif={config.look.motif} tone={blushTone(colors)} amount={10} palette={[pink.main, colors.gold, pink.soft]} />

      <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={shapeSpec.path} />
          </clipPath>
        </defs>
      </svg>

      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          height: "100%",
          minHeight: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "max(68px, calc(env(safe-area-inset-top, 0px) + 60px)) 16px max(40px, calc(env(safe-area-inset-bottom, 0px) + 32px))",
        }}
      >
        <Panel dir={isRtl ? "rtl" : "ltr"} lang={locale} border={pink.line} style={{ padding: "24px 18px 18px" }}>
          <p className="nc-eyebrow" style={{ color: pink.main }}>
            {single ? t("saveTheDate") : t("saveTheDates")}
          </p>
          <h2
            style={{
              color: colors.ink,
              margin: "8px 0 2px",
              fontSize: "clamp(24px, 7vw, 30px)",
            }}
          >
            {t(copy.title)}
          </h2>
          <p className="nc-lede" style={{ color: pink.main, fontSize: 16 }}>
            {single ? t("scratchSubtitleOne") : t("scratchSubtitleMany")}
          </p>
          <Ornament color={pink.main} style={{ margin: "12px auto" }} />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              flexShrink: 0,
              width: "100%",
            }}
          >
            <div
              ref={surfaceRef}
              className={`nc-scratch-surface is-${scratch.shape} by-${method}`}
              style={{
                position: "relative",
                width: boxW,
                height: boxH,
                margin: "0 auto 10px",
                flexShrink: 0,
                zIndex: 3,
              }}
            >
              <div
                className="nc-scratch-visual"
                style={{
                  position: "absolute",
                  inset: 0,
                  clipPath: `url(#${clipId})`,
                  WebkitClipPath: `url(#${clipId})`,
                  overflow: "hidden",
                  userSelect: "none",
                  background: scratchTablet(colors),
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: single ? shapeSpec.pad.single : shapeSpec.pad.list,
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: isRtl ? 12 : 10,
                      letterSpacing: isRtl ? "0.06em" : "0.22em",
                      color: pink.main,
                      fontWeight: 700,
                      fontFamily: rtlFont,
                      flexShrink: 0,
                      textTransform: isRtl ? "none" : "uppercase",
                    }}
                  >
                    {monthYear}
                  </p>
                  <div
                    aria-hidden
                    style={{
                      width: 48,
                      height: 1,
                      margin: isRtl ? "6px 0 8px" : "8px 0 10px",
                      background: `linear-gradient(90deg, transparent, ${pink.main}, transparent)`,
                      flexShrink: 0,
                    }}
                  />
                  {single ? renderSingle() : renderList()}
                  <div
                    aria-hidden
                    style={{
                      width: 48,
                      height: 1,
                      margin: isRtl ? "8px 0 6px" : "12px 0 8px",
                      background: `linear-gradient(90deg, transparent, ${pink.main}, transparent)`,
                      flexShrink: 0,
                    }}
                  />
                  <p
                    style={{
                      margin: 0,
                      color: colors.muted,
                      fontSize: isRtl ? 12 : 10,
                      letterSpacing: isRtl ? "0.04em" : "0.18em",
                      fontFamily: rtlFont,
                      fontWeight: 600,
                      flexShrink: 0,
                      textTransform: "uppercase",
                    }}
                  >
                    {config.city}
                  </p>
                </div>

                {!isRevealed && renderCover()}

                {showHint && !isRevealed && SHIMMER_TEXTURES.includes(texture) && method !== "slide" ? <div className="nc-foil-shimmer" /> : null}
                {showHint && !isRevealed && erases ? (
                  <div className={`nc-scratch-hint${isRtl ? " is-rtl" : ""}`} aria-hidden style={{ top: `${shapeSpec.labelY * 100 - 8}%` }}>
                    {method === "scratch" ? (
                      <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                        <path d="M16.4 16.4 L48.6 48.6" stroke={mix(colors.gold, "#000000", 70)} strokeWidth="3.4" strokeLinecap="round" />
                        <path d="M16.4 16.4 L48.6 48.6" stroke={colors.goldSoft} strokeWidth="1.55" strokeLinecap="round" />
                        <path d="M45.2 45.2 L50.4 50.4" stroke={mix(colors.gold, "#000000", 50)} strokeWidth="3.6" strokeLinecap="round" />
                        <path
                          d="M14 6.2 L15.35 11.1 L20.4 11.1 L16.35 14.15 L17.7 19.1 L14 16.05 L10.3 19.1 L11.65 14.15 L7.6 11.1 L12.65 11.1 Z"
                          fill="#FFF8EE"
                          stroke={colors.gold}
                          strokeWidth="0.9"
                          strokeLinejoin="round"
                        />
                        <circle cx="14" cy="14.2" r="1.1" fill={colors.gold} />
                      </svg>
                    ) : method === "rub" ? (
                      <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                        <path d="M40 14 L50 24 L30 44 L20 34 Z" fill="#FFF8EE" stroke={mix(colors.gold, "#000000", 70)} strokeWidth="1.6" strokeLinejoin="round" />
                        <path d="M20 34 C14 36 12 42 10 50 C18 48 24 46 30 44" fill={colors.goldSoft} stroke={mix(colors.gold, "#000000", 70)} strokeWidth="1.6" strokeLinejoin="round" />
                        <path d="M13 46 L17 42 M16 48 L20 44" stroke={mix(colors.gold, "#000000", 60)} strokeWidth="1.1" strokeLinecap="round" />
                      </svg>
                    ) : (
                      <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                        <circle cx="32" cy="32" r="13" fill="rgba(255,255,255,0.9)" stroke={mix(colors.ink, "#FFFFFF", 45)} strokeWidth="1.4" />
                        <circle cx="32" cy="32" r="21" stroke="rgba(255,255,255,0.85)" strokeWidth="1.4" strokeDasharray="3 4" />
                        <path d="M10 32 H18 M46 32 H54" stroke={mix(colors.ink, "#FFFFFF", 45)} strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                    )}
                  </div>
                ) : null}
              </div>
              {/* Outline art sits outside the clip so the edge stays crisp. */}
              <svg aria-hidden className="nc-scratch-outline" viewBox="0 0 1 1" preserveAspectRatio="none">
                <path d={shapeSpec.path} stroke={outline} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                {shapeSpec.extra ? <path d={shapeSpec.extra} stroke={outline} strokeWidth={0.8} opacity={0.55} vectorEffect="non-scaling-stroke" /> : null}
                {shapeSpec.dashed ? <path d={shapeSpec.dashed} stroke={outline} strokeWidth={1} strokeDasharray="5 5" opacity={0.8} vectorEffect="non-scaling-stroke" /> : null}
              </svg>
              <div ref={fxRef} aria-hidden className="nc-scratch-fx" />
            </div>

            {!isRevealed ? (
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.currentTarget.blur();
                  void celebrate();
                }}
                style={{
                  marginTop: 2,
                  marginBottom: 4,
                  padding: "11px 20px",
                  borderRadius: 999,
                  border: `1px solid ${pink.line}`,
                  background: mix(colors.blushSoft, colors.cardSolid, 15),
                  color: colors.ink,
                  fontSize: isRtl ? 12 : 11,
                  fontWeight: 700,
                  letterSpacing: isRtl ? "0.04em" : "0.16em",
                  cursor: "pointer",
                  minHeight: 42,
                  flexShrink: 0,
                  position: "relative",
                  zIndex: 4,
                  fontFamily: rtlFont,
                }}
              >
                {t("revealInstantly")}
              </button>
            ) : (
              <ScrollDownHint
                placement="afterContent"
                color={pink.main}
                glow={alpha(pink.main, 55)}
                style={{
                  marginTop: 2,
                  marginBottom: 4,
                  minHeight: 42,
                  justifyContent: "center",
                  zIndex: 4,
                }}
              />
            )}
          </div>
        </Panel>
      </div>
    </section>
  );
}

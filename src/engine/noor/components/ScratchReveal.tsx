"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useCard } from "../context";
import { alpha, blushTone, eventDate, localDigits, mix, monthName } from "../format";
import { inkOn, scratchTablet } from "../legibility";
import { Ornament, Panel, ScrollDownHint } from "./shared";
import { Ambient } from "./motifs";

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
  const foil = config.look.scratchFoil;
  const clipId = `nc-scratch-clip-${useId().replace(/:/g, "")}`;

  const cardRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const isDrawing = useRef(false);
  const hasTriggered = useRef(false);
  const revealedRef = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const lastSampleAt = useRef(0);
  const samplePending = useRef(false);
  const brushWidth = useRef(40);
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
    isDrawing.current = false;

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

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    if (!ctxRef.current) ctxRef.current = canvas.getContext("2d", { willReadFrequently: true });
    return ctxRef.current;
  }, []);

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current || isDrawing.current) return;
    const ctx = getCtx();
    if (!ctx) return;
    const width = Math.round(canvas.offsetWidth);
    const height = Math.round(canvas.offsetHeight);
    if (width < 2 || height < 2) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    // Resolve color-mix() etc. through the browser so canvas gets plain colours.
    const probe = (value: string) => {
      const el = document.createElement("span");
      el.style.color = value;
      canvas.parentElement?.appendChild(el);
      const out = getComputedStyle(el).color;
      el.remove();
      return out || value;
    };
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, probe(mix(foil, "#FFFFFF", 10)));
    grad.addColorStop(0.32, probe(mix(foil, "#FFFFFF", 45)));
    grad.addColorStop(0.68, probe(foil));
    grad.addColorStop(1, probe(mix(foil, "#000000", 78)));
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(255,255,255,0.34)";
    for (let i = 0; i < 34; i++) {
      ctx.beginPath();
      ctx.arc((i * 47) % width, (i * 73) % height, 1.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = probe(inkOn([foil], [colors.ink, colors.cardSolid]));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = isRtl ? "bold 13px Amiri, serif" : '600 11px "DM Sans", sans-serif';
    ctx.fillText(t("scratchFoil"), width / 2, height / 2 - 4);
    ctx.font = isRtl ? "12px Amiri, serif" : '500 10px "DM Sans", sans-serif';
    ctx.globalAlpha = 0.72;
    ctx.fillText(t("scratchFoilHint"), width / 2, height / 2 + 16);
    ctx.globalAlpha = 1;
    brushWidth.current = Math.max(40, Math.min(width, height) * 0.18);
  }, [getCtx, isRtl, t, foil, colors.ink, colors.cardSolid]);

  useEffect(() => {
    paintFoil();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    let lastW = canvas.offsetWidth;
    let lastH = canvas.offsetHeight;
    const observer = new ResizeObserver(() => {
      if (isDrawing.current || revealedRef.current) return;
      const nextW = canvas.offsetWidth;
      const nextH = canvas.offsetHeight;
      if (Math.abs(nextW - lastW) < 2 && Math.abs(nextH - lastH) < 2) return;
      lastW = nextW;
      lastH = nextH;
      paintFoil();
    });
    observer.observe(canvas);
    // Fonts may arrive after first paint; repaint the foil text once they do.
    void document.fonts?.ready.then(() => paintFoil());
    return () => observer.disconnect();
  }, [paintFoil]);

  const sampleReveal = useCallback(() => {
    if (revealedRef.current) return;
    const canvas = canvasRef.current;
    const ctx = getCtx();
    if (!canvas || !ctx || canvas.width < 2 || canvas.height < 2) return;
    try {
      const step = 8;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let clear = 0;
      let total = 0;
      for (let y = 0; y < canvas.height; y += step) {
        for (let x = 0; x < canvas.width; x += step) {
          total++;
          if (data[(y * canvas.width + x) * 4 + 3] < 128) clear++;
        }
      }
      if (total > 0 && (clear / total) * 100 > 26) void celebrate();
    } catch {
      // ignore
    }
  }, [celebrate, getCtx]);

  const scheduleSample = useCallback(
    (force = false) => {
      if (revealedRef.current) return;
      const now = performance.now();
      if (!force && now - lastSampleAt.current < 160) return;
      if (samplePending.current) return;
      samplePending.current = true;
      requestAnimationFrame(() => {
        samplePending.current = false;
        lastSampleAt.current = performance.now();
        sampleReveal();
      });
    },
    [sampleReveal],
  );

  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      const ctx = getCtx();
      if (!canvas || !ctx || revealedRef.current) return;
      let rect = rectRef.current;
      if (!rect || rect.width < 1 || rect.height < 1) {
        rect = canvas.getBoundingClientRect();
        rectRef.current = rect;
      }
      if (rect.width < 1 || rect.height < 1) return;
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = brushWidth.current;
      const prev = lastPoint.current;
      ctx.beginPath();
      if (prev) {
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.arc(x, y, brushWidth.current / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      lastPoint.current = { x, y };
      scheduleSample(false);
    },
    [getCtx, scheduleSample],
  );

  useEffect(
    () => () => {
      if (unlockTimerRef.current != null) window.clearTimeout(unlockTimerRef.current);
      unlockMainScroll();
    },
    [unlockMainScroll],
  );

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || isRevealed) return;

    const beginStroke = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || revealedRef.current) return;
      isDrawing.current = true;
      lastPoint.current = null;
      rectRef.current = canvas.getBoundingClientRect();
      brushWidth.current = Math.max(40, Math.min(canvas.width, canvas.height) * 0.18);
      setShowHint(false);
      lockMainScroll();
      scratchAt(clientX, clientY);
    };
    const endStroke = () => {
      if (!isDrawing.current) return;
      isDrawing.current = false;
      lastPoint.current = null;
      rectRef.current = null;
      scheduleSample(true);
      if (!revealedRef.current) unlockMainScroll();
    };
    const onTouchStart = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      const touch = event.changedTouches[0];
      if (touch) beginStroke(touch.clientX, touch.clientY);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!isDrawing.current) return;
      if (event.cancelable) event.preventDefault();
      const touch = event.changedTouches[0];
      if (touch) scratchAt(touch.clientX, touch.clientY);
    };
    const onTouchEnd = () => endStroke();
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      event.preventDefault();
      try {
        surface.setPointerCapture(event.pointerId);
      } catch {
        // ignore
      }
      beginStroke(event.clientX, event.clientY);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !isDrawing.current) return;
      scratchAt(event.clientX, event.clientY);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      endStroke();
    };

    surface.addEventListener("touchstart", onTouchStart, { passive: false });
    surface.addEventListener("touchmove", onTouchMove, { passive: false });
    surface.addEventListener("touchend", onTouchEnd);
    surface.addEventListener("touchcancel", onTouchEnd);
    surface.addEventListener("pointerdown", onPointerDown);
    surface.addEventListener("pointermove", onPointerMove);
    surface.addEventListener("pointerup", onPointerUp);
    surface.addEventListener("pointercancel", onPointerUp);
    return () => {
      if (!revealedRef.current) unlockMainScroll();
      surface.removeEventListener("touchstart", onTouchStart);
      surface.removeEventListener("touchmove", onTouchMove);
      surface.removeEventListener("touchend", onTouchEnd);
      surface.removeEventListener("touchcancel", onTouchEnd);
      surface.removeEventListener("pointerdown", onPointerDown);
      surface.removeEventListener("pointermove", onPointerMove);
      surface.removeEventListener("pointerup", onPointerUp);
      surface.removeEventListener("pointercancel", onPointerUp);
    };
  }, [isRevealed, lockMainScroll, scheduleSample, scratchAt, unlockMainScroll]);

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

  const tabletHeight = single ? "min(230px, 40vh)" : many ? "min(320px, 50vh)" : "min(280px, 46vh)";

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
            <path d="M0.08,0.26 C0.08,0.08 0.26,0.015 0.5,0.015 C0.74,0.015 0.92,0.08 0.92,0.26 L0.92,0.9 Q0.92,0.975 0.8,0.975 L0.2,0.975 Q0.08,0.975 0.08,0.9 Z" />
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
            {t("scratchTitle")}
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
              className="nc-scratch-surface"
              style={{
                position: "relative",
                width: single ? "min(236px, 70vw)" : "min(268px, 78vw)",
                height: tabletHeight,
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
                    padding: single ? "40px 24px 24px" : isRtl ? "36px 22px 28px" : "52px 28px 34px",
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

                {!isRevealed && (
                  <canvas
                    ref={canvasRef}
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      zIndex: 2,
                      pointerEvents: "none",
                      touchAction: "none",
                      transform: "translateZ(0)",
                    }}
                  />
                )}

                {showHint && !isRevealed && (
                  <>
                    <div className="nc-foil-shimmer" />
                    <div className={`nc-scratch-hint${isRtl ? " is-rtl" : ""}`} aria-hidden>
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
                    </div>
                  </>
                )}
              </div>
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

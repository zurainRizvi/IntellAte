"use client";

import React, { useEffect, useRef, useState } from "react";
import { useCard } from "../context";

/**
 * The card's one ornament: a hairline rule with a small centred point. Kept
 * deliberately quiet so type carries the design.
 */
export function Ornament({ color, width = 96, style }: { color?: string; width?: number; style?: React.CSSProperties }) {
  const { config } = useCard();
  const c = color ?? config.look.colors.gold;
  return (
    <div className="nc-ornament" style={{ color: c, maxWidth: width, ...style }} aria-hidden>
      <span className="nc-ornament-line" />
      <span className="nc-ornament-dot" />
      <span className="nc-ornament-line" />
    </div>
  );
}

/** Solid surface that carries text. Never translucent enough to let a busy background through. */
export function Panel({
  children,
  bg,
  border,
  ink,
  style,
  className = "",
  dir,
  lang,
}: {
  children: React.ReactNode;
  bg?: string;
  border?: string;
  ink?: string;
  style?: React.CSSProperties;
  className?: string;
  dir?: "rtl" | "ltr";
  lang?: string;
}) {
  const { config } = useCard();
  const { colors } = config.look;
  return (
    <div
      className={`nc-panel ${className}`}
      dir={dir}
      lang={lang}
      style={{
        background: bg ?? colors.cardSolid,
        borderColor: border ?? colors.goldLine,
        color: ink ?? colors.ink,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/**
 * True while `ref` is at least `threshold` visible inside the card scroller
 * (falls back to the viewport). Drives scene `playing` props.
 */
export function useInView<T extends HTMLElement>(ref: React.RefObject<T | null>, threshold = 0.35): boolean {
  const { scrollerRef } = useCard();
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting && entry.intersectionRatio >= threshold);
      },
      { root: scrollerRef.current, threshold: [0, threshold, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, scrollerRef, threshold]);
  return inView;
}

/** One snap page. The shell never animates; décor lives on child elements. */
export function Page({
  className = "",
  id,
  style,
  children,
  ref,
}: {
  className?: string;
  id?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  ref?: React.Ref<HTMLElement>;
}) {
  return (
    <section
      ref={ref}
      id={id}
      style={{ width: "100%", margin: 0, borderRadius: 0, transform: "none", ...style }}
      className={`nc-page nc-snap ${className}`}
    >
      {children}
    </section>
  );
}

/** Scroll the card one snap-page down from the page containing `from`. */
export function scrollCardDown(scroller: HTMLElement | null, from?: HTMLElement | null) {
  if (!scroller) return;
  const pages = Array.from(scroller.querySelectorAll<HTMLElement>(".nc-snap"));
  const current = from?.closest(".nc-snap") as HTMLElement | null;
  const idx = current ? pages.indexOf(current) : -1;
  const next = idx >= 0 ? pages[idx + 1] : null;
  if (next) {
    const top = scroller.scrollTop + next.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    scroller.scrollTo({ top, behavior: "smooth" });
    return;
  }
  scroller.scrollBy({ top: scroller.clientHeight, behavior: "smooth" });
}

export function ScrollDownHint({
  color = "rgba(255, 248, 232, 0.95)",
  glow = "rgba(224, 192, 117, 0.85)",
  placement = "footer",
  surface,
  style,
}: {
  color?: string;
  glow?: string;
  /** Solid chip behind the cue, for pages whose background is an image or busy gradient. */
  surface?: string;
  /** `footer` pins to the bottom of a one-viewport page; `afterContent` flows under content. */
  placement?: "footer" | "afterContent";
  style?: React.CSSProperties;
}) {
  const { t, isRtl, scrollerRef } = useCard();
  const ref = useRef<HTMLButtonElement>(null);
  const isFlow = placement === "afterContent";
  return (
    <button
      ref={ref}
      type="button"
      className={`nc-scroll-hint${isRtl ? " is-rtl" : ""}`}
      aria-label={t("scrollDownAria")}
      onClick={() => scrollCardDown(scrollerRef.current, ref.current)}
      style={
        {
          "--scroll-hint-color": color,
          "--scroll-hint-glow": glow,
          position: isFlow ? "relative" : "absolute",
          left: isFlow ? undefined : 0,
          right: isFlow ? undefined : 0,
          bottom: isFlow ? undefined : "max(10px, calc(env(safe-area-inset-bottom, 0px) + 6px))",
          zIndex: 6,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 3,
          width: isFlow ? "100%" : undefined,
          margin: isFlow ? "8px auto 0" : 0,
          padding: isFlow ? "6px 12px 10px" : "6px 12px",
          border: "none",
          background: "transparent",
          cursor: "pointer",
          WebkitTapHighlightColor: "transparent",
          pointerEvents: "auto",
          touchAction: "manipulation",
          ...style,
        } as React.CSSProperties
      }
    >
      <span
        className="nc-scroll-hint-label"
        style={surface ? { background: surface, padding: "4px 12px", borderRadius: 999, boxShadow: "0 4px 14px rgba(0,0,0,0.18)" } : undefined}
      >
        {t("scrollDown")}
      </span>
      <span className="nc-scroll-hint-chevron" aria-hidden />
    </button>
  );
}

/**
 * Mounts children only when the guest approaches this slot, keeping a
 * full-viewport snap placeholder so scroll rhythm stays stable.
 */
export function LazySnap({ children, rootMargin = "220% 0px" }: { children: React.ReactNode; rootMargin?: string }) {
  const { scrollerRef } = useCard();
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (active) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActive(true);
          observer.disconnect();
        }
      },
      { root: scrollerRef.current, rootMargin, threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [active, rootMargin, scrollerRef]);

  if (active) return <>{children}</>;
  return (
    <div
      ref={ref}
      className="nc-snap nc-lazy-placeholder"
      aria-hidden
      style={{ width: "100%", flexShrink: 0, pointerEvents: "none", background: "transparent" }}
    />
  );
}

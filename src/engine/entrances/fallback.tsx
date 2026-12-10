"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { tx } from "@/engine/schema";
import type { EntranceProps } from "./types";

/**
 * Minimal tap-to-open entrance used by the Noor engine until (or unless) a
 * richer entrance is available. A transparent layer with one glowing pill
 * button (the original "tap to begin" fizz), so whatever the opening stage
 * paints underneath (poster or page colours) stays visible.
 *
 * Styles live in the Noor stylesheet under `.noor-card .nc-fizzy*`.
 */
const PARTICLES = 42;
const FIZZ_MS = 1180;

export function FallbackEntrance({ config, locale, reducedMotion, onOpen, onDone }: EntranceProps) {
  const [active, setActive] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const firedRef = useRef(false);
  const usedTouchRef = useRef(false);
  const timers = useRef<number[]>([]);
  const onOpenRef = useRef(onOpen);
  const onDoneRef = useRef(onDone);
  const isRtl = locale === "ur";
  const label = tx(config.entrance.tapLabel, locale) || (isRtl ? "شروع کریں" : "Tap to begin");

  useEffect(() => {
    onOpenRef.current = onOpen;
    onDoneRef.current = onDone;
  });

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const open = useCallback(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    setActive(true);
    // Same turn as the gesture, so the engine may start video and music.
    onOpenRef.current();
    const fizz = reducedMotion ? 120 : FIZZ_MS;
    timers.current.push(
      window.setTimeout(() => setLeaving(true), fizz),
      window.setTimeout(() => onDoneRef.current(), fizz + 350),
    );
  }, [reducedMotion]);

  const attach = useCallback(
    (node: HTMLButtonElement | null) => {
      if (!node) return;
      let sx = 0;
      let sy = 0;
      const onStart = (e: TouchEvent) => {
        const t = e.changedTouches[0];
        if (!t) return;
        usedTouchRef.current = true;
        sx = t.clientX;
        sy = t.clientY;
      };
      const onEnd = (e: TouchEvent) => {
        const t = e.changedTouches[0];
        if (!t || Math.hypot(t.clientX - sx, t.clientY - sy) > 18) return;
        // Prevent the synthetic click that would double-fire.
        e.preventDefault();
        open();
      };
      node.addEventListener("touchstart", onStart, { passive: true });
      node.addEventListener("touchend", onEnd, { passive: false });
      return () => {
        node.removeEventListener("touchstart", onStart);
        node.removeEventListener("touchend", onEnd);
      };
    },
    [open],
  );

  return (
    <div className={`nc-fallback-entrance${leaving ? " is-leaving" : ""}`}>
      <div className={`nc-fizzy${active ? " is-active" : ""}${isRtl ? " is-rtl" : ""}`}>
        <button
          ref={attach}
          type="button"
          className="nc-fizzy-button"
          aria-label={label}
          onClick={() => {
            if (usedTouchRef.current) {
              usedTouchRef.current = false;
              return;
            }
            open();
          }}
        >
          <span className="nc-fizzy-shine" />
          <span className="nc-fizzy-content">
            <span className="nc-fizzy-spark">✦</span>
            <span className="nc-fizzy-text">{isRtl ? label : label.toUpperCase()}</span>
            <span className="nc-fizzy-arrow">{isRtl ? "←" : "→"}</span>
          </span>
          <span className="nc-fizzy-success">
            <span>✦</span>
          </span>
          <span className="nc-fizzy-particles" aria-hidden="true">
            {Array.from({ length: PARTICLES }, (_, index) => (
              <span
                key={index}
                className="nc-fizzy-particle"
                style={
                  {
                    "--angle": `${(360 / PARTICLES) * index}deg`,
                    "--distance": `${38 + ((index * 17) % 54)}px`,
                    "--size": `${2 + ((index * 7) % 5)}px`,
                    "--delay": `${((index * 13) % 25) / 100}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </span>
        </button>
      </div>
    </div>
  );
}

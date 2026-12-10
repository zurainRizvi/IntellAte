"use client";

import { useEffect, useRef, useState, type Ref } from "react";

export const PHONE_W = 390;
export const PHONE_H = 844;

/**
 * Renders a page at a real phone viewport (390×844) and scales it to fit the
 * container, so cards lay out exactly as on a phone at any preview size.
 */
export function ScaledFrame({
  src,
  title,
  className = "",
  frameRef,
  onLoad,
  interactive = true,
}: {
  src: string;
  title: string;
  className?: string;
  frameRef?: Ref<HTMLIFrameElement>;
  onLoad?: () => void;
  interactive?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e?.contentRect.width ?? 0;
      const h = e?.contentRect.height ?? 0;
      if (w && h) setScale(Math.min(w / PHONE_W, h / PHONE_H));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrap} className={`sf-scaled ${className}`}>
      {scale > 0 && (
        <iframe
          ref={frameRef}
          title={title}
          src={src}
          width={PHONE_W}
          height={PHONE_H}
          tabIndex={interactive ? 0 : -1}
          className={`sf-scaled-iframe${ready ? " is-ready" : ""}${interactive ? "" : " is-inert"}`}
          style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
          onLoad={() => {
            setReady(true);
            onLoad?.();
          }}
          allow="autoplay; fullscreen"
        />
      )}
    </div>
  );
}

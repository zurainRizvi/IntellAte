import React from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, Phone, StatusBar, appear, brand, easeInOut, easeOut, p, sans, serif, serifItalic } from "../chapters/kit";

/**
 * Shared pieces for the first social campaign: five 9:16 reels, 1080×1920 at 30 fps.
 * Text stays inside the reel safe area (about y 230 to 1500), clear of the
 * Instagram and Facebook captions and buttons.
 */

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const s = (sec: number) => Math.round(sec * FPS);

export const Bg: React.FC<{ children: React.ReactNode; tint?: string }> = ({ children, tint = "rgba(217,187,120,0.13)" }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 90% 60% at 50% 42%, ${tint}, rgba(0,0,0,0) 70%), linear-gradient(170deg, #0e0d12, #050507)`,
      fontFamily: sans,
      color: C.ivory,
      overflow: "hidden",
    }}
  >
    {children}
  </AbsoluteFill>
);

/** Music under the whole reel, faded in and out. */
export const Music: React.FC<{ src: string; total: number; from?: number }> = ({ src, total, from = 0 }) => (
  <Audio
    src={staticFile(`campaign/${src}`)}
    startFrom={from}
    volume={(f) => 0.85 * Math.min(1, f / 20) * Math.min(1, (total - f) / 45)}
  />
);

export const Kick: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontWeight: 500, fontSize: 30, letterSpacing: "0.24em", textTransform: "uppercase", color: C.gold, ...style }}>{brand(children)}</div>
);

export const Big: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ children, size = 104, style }) => (
  <div style={{ fontFamily: serif, fontSize: size, lineHeight: 1.03, letterSpacing: "-0.012em", ...style }}>{children}</div>
);

export const Em: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ fontFamily: serifItalic, fontStyle: "italic", color: C.gold }}>{children}</span>
);

/** A centred block of text that rises in at `at` and leaves at `until`. */
export const Say: React.FC<{ at: number; until?: number; top: number; children: React.ReactNode; align?: "center" | "left" }> = ({ at, until = Infinity, top, children, align = "center" }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top, textAlign: align, ...appear(f, at, until, 16, 26) }}>
      {children}
    </div>
  );
};

/** The IntellAte mark: the I, then the A drawn and turned into a play button. */
export const Mark: React.FC<{ at: number; size: number; k?: number }> = ({ at, size, k: sp = 1 }) => {
  const f = useCurrentFrame();
  const q = (a: number, b: number) => p(f, at + a * sp, at + b * sp);
  const bar = easeOut(q(0, 12));
  const draw = easeOut(q(6, 30));
  const cross = q(24, 32);
  const t = easeInOut(q(36, 62));
  const rot = 90 * t;
  const shrink = 1 - 0.14 * Math.sin(Math.PI * t);
  return (
    <svg viewBox="14 30 154 130" width={size} height={(size * 130) / 154} style={{ overflow: "visible" }}>
      <rect x="21" y={39.5 + 111 * (1 - bar)} width="16" height={111 * bar} fill={C.ivory} />
      <g transform={`rotate(${rot} 100 95) translate(100 95) scale(${shrink}) translate(-100 -95)`}>
        <path d="M55 140 L100 50 L145 140 Z" fill="none" stroke={C.ivory} strokeWidth="13" strokeMiterlimit="10" strokeDasharray="300" strokeDashoffset={300 * (1 - draw)} />
        <path d="M78 112 H122" stroke={C.gold} strokeWidth="9" opacity={cross} />
      </g>
    </svg>
  );
};

/** Text written left to right with a gold cursor riding the edge. */
export const Write: React.FC<{ at: number; dur: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, dur, children, style }) => {
  const f = useCurrentFrame();
  const k = easeInOut(p(f, at, at + dur));
  const caret = f >= at && f < at + dur + 10;
  return (
    <div style={{ position: "relative", display: "inline-block", ...style }}>
      <div style={{ clipPath: `inset(-20% ${100 - k * 100}% -20% 0)` }}>{children}</div>
      {caret && <div style={{ position: "absolute", top: "12%", bottom: "6%", left: `${k * 100}%`, width: 4, marginLeft: 4, background: C.gold }} />}
    </div>
  );
};

/** Full logo lockup, animated from `at` (about 3.3 s to finish). */
export const Lockup: React.FC<{ at: number; scale?: number; speed?: number }> = ({ at, scale = 1, speed = 1 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 34 * scale }}>
    <Mark at={at} size={190 * scale} k={speed} />
    <div>
      <Write at={at + 64 * speed} dur={22 * speed} style={{ fontFamily: serif, fontSize: 112 * scale, lineHeight: 1, letterSpacing: "-0.01em" }}>
        Intell<span style={{ color: C.gold }}>A</span>te
      </Write>
      <div style={{ height: 10 * scale }} />
      <Write at={at + 88 * speed} dur={24 * speed} style={{ fontFamily: serif, fontSize: 31 * scale, color: C.gold, letterSpacing: "0.02em" }}>
        IntellectualAutomations
      </Write>
    </div>
  </div>
);

/** Closing card on every reel: follow, and where to order. */
export const EndCard: React.FC<{ at: number; line?: React.ReactNode }> = ({ at, line = "Follow for the next one." }) => {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const k = easeOut(p(f, at, at + 14));
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <Bg>
        <div style={{ position: "absolute", top: 560, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <Lockup at={at + 2} scale={0.95} speed={0.5} />
        </div>
        <Say at={at + 44} top={900}>
          <Big size={84}>{line}</Big>
        </Say>
        <Say at={at + 54} top={1120}>
          <div style={{ display: "inline-flex", gap: 22, alignItems: "center", padding: "22px 40px", borderRadius: 99, border: `2px solid ${C.gold}`, fontSize: 42, fontWeight: 500 }}>
            @intell_ate
          </div>
          <div style={{ marginTop: 34, fontSize: 36, color: C.muted, letterSpacing: "0.02em" }}>intellate.vercel.app</div>
        </Say>
      </Bg>
    </AbsoluteFill>
  );
};

/** A card's own film, full-bleed, with a slow push-in and a fade at each end. */
export const Clip: React.FC<{ src: string; from: number; dur: number; label?: string; startAt?: number; dim?: number }> = ({ src, from, dur, label, startAt = 0, dim = 0.35 }) => {
  const f = useCurrentFrame();
  const local = f - from;
  if (local < 0 || local >= dur) return null;
  const fade = Math.min(1, local / 8, (dur - local) / 8);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Sequence from={from} durationInFrames={dur} layout="none">
        <OffthreadVideo
          src={staticFile(`campaign/${src}`)}
          startFrom={startAt}
          muted
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + 0.05 * (local / dur)})` }}
        />
      </Sequence>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(5,5,7,${dim + 0.45}) 0%, rgba(5,5,7,${dim}) 32%, rgba(5,5,7,0) 55%, rgba(5,5,7,${dim + 0.3}) 100%)` }} />
      {label && (
        <div style={{ position: "absolute", left: 80, top: 1390, fontSize: 30, letterSpacing: "0.2em", textTransform: "uppercase", color: C.ivory, opacity: 0.85 }}>{label}</div>
      )}
    </AbsoluteFill>
  );
};

/** A pill that pops in. */
export const Chip: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties; size?: number }> = ({ at, children, style, size = 40 }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 12));
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 18,
        padding: `${size * 0.5}px ${size * 0.85}px`,
        borderRadius: 999,
        background: "rgba(243,236,223,0.07)",
        border: "1.5px solid rgba(243,236,223,0.16)",
        fontSize: size,
        fontWeight: 500,
        opacity: k,
        transform: `translateY(${(1 - k) * 24}px) scale(${0.92 + 0.08 * k})`,
        ...style,
      }}
    >
      <span style={{ width: size * 0.32, height: size * 0.32, borderRadius: 99, background: C.gold, flex: "none" }} />
      {children}
    </div>
  );
};

/** The tall phone used across the reels. */
export const BigPhone: React.FC<{ x?: number; y?: number; w?: number; at?: number; children: React.ReactNode }> = ({ x = 280, y = 520, w = 520, at = 0, children }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 18));
  return (
    <div style={{ opacity: k, transform: `translateY(${(1 - k) * 80}px)` }}>
      <Phone x={x} y={y} w={w}>
        <StatusBar />
        {children}
      </Phone>
    </div>
  );
};

export const Video: React.FC<{ src: string; from?: number; startAt?: number }> = ({ src, from = 0, startAt = 0 }) => (
  <Sequence from={from} layout="none">
    <OffthreadVideo src={staticFile(`campaign/${src}`)} startFrom={startAt} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
  </Sequence>
);

export const Poster: React.FC<{ src: string; style?: React.CSSProperties }> = ({ src, style }) => (
  <Img src={staticFile(`campaign/${src}`)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...style }} />
);

/** Characters typed over `dur` frames from `at`. */
export function typed(f: number, at: number, text: string, cps = 1.4) {
  const n = Math.max(0, Math.floor((f - at) * cps));
  return text.slice(0, n);
}

export function useFrame() {
  return { f: useCurrentFrame(), fps: useVideoConfig().fps };
}

export { C, p, easeOut, easeInOut, serif, sans };

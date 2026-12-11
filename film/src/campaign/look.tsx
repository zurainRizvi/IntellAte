import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { rng } from "../timing";
import { C, Phone, StatusBar, easeInOut, easeOut, p, sans, serif, serifItalic } from "../chapters/kit";

/**
 * The look of campaign 1: blurred card films behind everything, gold dust,
 * phones that float with a slight 3D tilt, and short lines revealed word by word.
 * Every component reads the frame of the Scene it sits in.
 */

export const sec = (x: number) => Math.round(x * 30);

/** Clip lengths in seconds, so a clip loops instead of running out. */
const LEN: Record<string, number> = {
  "sehra-opening": 11.5,
  "mehr-event": 10,
  "sitara-closing": 10,
  "rang-mahal-opening": 6,
  "gulnar-opening": 6.2,
  "kangan-event": 6,
  "lantern-journey": 16,
};
const clipLen = (src: string) => LEN[src] ?? 7.9;

/** A card film (from public/campaign), looped, covering its box. */
export const Film: React.FC<{ src: string; start?: number; style?: React.CSSProperties; rate?: number }> = ({ src, start = 0, style, rate = 1 }) => {
  const len = Math.floor(clipLen(src) * 30) - 2 - start;
  return (
    <Loop durationInFrames={Math.max(30, Math.floor(len / rate))} layout="none">
      <OffthreadVideo
        src={staticFile(`campaign/${src}.mp4`)}
        startFrom={start}
        playbackRate={rate}
        muted
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...style }}
      />
    </Loop>
  );
};

export const Pic: React.FC<{ src: string; style?: React.CSSProperties }> = ({ src, style }) => (
  <Img src={staticFile(`campaign/${src}.jpg`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...style }} />
);

/** Dark stage. With `film`, that film plays behind, blurred and dimmed. */
export const Stage: React.FC<{ film?: string; pic?: string; dim?: number; children?: React.ReactNode }> = ({ film, pic, dim = 0.62, children }) => (
  <AbsoluteFill style={{ background: "linear-gradient(170deg,#0e0d12,#050507)", fontFamily: sans, color: C.ivory, overflow: "hidden" }}>
    {(film || pic) && (
      <AbsoluteFill style={{ filter: "blur(38px) saturate(1.15)", transform: "scale(1.25)" }}>
        {film ? <Film src={film} /> : <Pic src={pic!} />}
      </AbsoluteFill>
    )}
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 55% at 50% 45%, rgba(5,5,7,${dim - 0.25}), rgba(5,5,7,${dim + 0.25}))` }} />
    <Dust />
    {children}
  </AbsoluteFill>
);

/** Slow gold dust drifting upward. */
export const Dust: React.FC<{ n?: number }> = ({ n = 46 }) => {
  const f = useCurrentFrame();
  const r = rng(7);
  const dots = Array.from({ length: n }, () => ({ x: r() * 1080, y: r() * 1920, s: 2 + r() * 5, v: 0.4 + r() * 1.1, ph: r() * 6.28, a: 0.15 + r() * 0.45 }));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {dots.map((d, i) => {
        const y = (((d.y - f * d.v) % 1920) + 1920) % 1920;
        const x = d.x + Math.sin(f / 50 + d.ph) * 18;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: d.s, height: d.s, borderRadius: 99, background: C.gold, opacity: d.a * (0.6 + 0.4 * Math.sin(f / 20 + d.ph)), boxShadow: `0 0 ${d.s * 3}px ${C.gold}` }} />;
      })}
    </AbsoluteFill>
  );
};

/** One beat of a reel: its own clock, a soft fade at both ends and a slow push-in. */
export const Scene: React.FC<{ from: number; dur: number; children: React.ReactNode }> = ({ from, dur, children }) => (
  <Sequence from={from} durationInFrames={dur}>
    <SceneInner dur={dur}>{children}</SceneInner>
  </Sequence>
);
const SceneInner: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = Math.min(easeOut(p(f, 0, 12)), 1 - p(f, dur - 10, dur));
  return <AbsoluteFill style={{ opacity: o, transform: `scale(${1.0 + 0.025 * (f / dur)})` }}>{children}</AbsoluteFill>;
};

/** A line revealed word by word. Words wrapped in *stars* turn gold italic. */
export const Line: React.FC<{ text: string; at?: number; top: number; size?: number; kicker?: string; sub?: string; until?: number }> = ({ text, at = 6, top, size = 112, kicker, sub, until = Infinity }) => {
  const f = useCurrentFrame();
  const out = 1 - p(f, until - 8, until);
  const words: { w: string; em: boolean }[] = [];
  let em = false;
  for (const raw of text.split(" ")) {
    const starts = raw.startsWith("*");
    const ends = raw.endsWith("*");
    if (starts) em = true;
    words.push({ w: raw.replace(/\*/g, ""), em });
    if (ends) em = false;
  }
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top, textAlign: "center", opacity: out }}>
      {kicker && (
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: "0.26em", textTransform: "uppercase", color: C.gold, marginBottom: 28, opacity: easeOut(p(f, at - 4, at + 10)) }}>{kicker}</div>
      )}
      <div style={{ fontFamily: serif, fontSize: size, lineHeight: 1.04, letterSpacing: "-0.012em", textShadow: "0 6px 40px rgba(0,0,0,0.6)" }}>
        {words.map((w, i) => {
          const k = easeOut(p(f, at + i * 3, at + i * 3 + 14));
          return (
            <span key={i} style={{ display: "inline-block", marginRight: "0.24em", opacity: k, transform: `translateY(${(1 - k) * 0.4}em)`, filter: `blur(${(1 - k) * 8}px)`, ...(w.em ? { fontFamily: serifItalic, fontStyle: "italic", color: C.gold } : {}) }}>
              {w.w}
            </span>
          );
        })}
      </div>
      {sub && <div style={{ marginTop: 28, fontSize: 38, lineHeight: 1.35, color: C.muted, opacity: easeOut(p(f, at + words.length * 3 + 6, at + words.length * 3 + 20)) }}>{sub}</div>}
    </div>
  );
};

/** A phone that rises in and floats with a gentle 3D tilt. */
export const FloatPhone: React.FC<{ x?: number; y?: number; w?: number; at?: number; tilt?: number; children: React.ReactNode }> = ({ x = 280, y = 560, w = 520, at = 0, tilt = 1, children }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 22));
  const h = w * 2.05;
  const ry = Math.sin((f - at) / 55) * 7 * tilt;
  const rx = 5 * tilt + Math.cos((f - at) / 70) * 2 * tilt;
  const fy = Math.sin((f - at) / 42) * 10;
  return (
    <AbsoluteFill style={{ perspective: 2400, opacity: k }}>
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transformOrigin: `${x + w / 2}px ${y + h / 2}px`, transform: `translateY(${(1 - k) * 140 + fy}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${0.9 + 0.1 * k})` }}>
        <div style={{ position: "absolute", left: x + w * 0.1, top: y + h * 0.95, width: w * 0.8, height: 60, borderRadius: "50%", background: "rgba(0,0,0,0.55)", filter: "blur(30px)" }} />
        <Phone x={x} y={y} w={w}>
          {/* Screens are drawn at 490 px wide and scaled to the phone, so every phone looks the same. */}
          <div style={{ position: "absolute", left: 0, top: 0, width: 490, height: (490 * 1.99) / 0.94, transform: `scale(${(w * 0.94) / 490})`, transformOrigin: "0 0" }}>
            <StatusBar />
            {children}
          </div>
        </Phone>
      </div>
    </AbsoluteFill>
  );
};

/** A small floating card used around phones: map, calendar, RSVP… */
export const Tile: React.FC<{ x: number; y: number; at: number; w?: number; children: React.ReactNode; drift?: number }> = ({ x, y, at, w = 300, children, drift = 0 }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 16));
  const fy = Math.sin((f + drift * 40) / 38) * 12;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        padding: 26,
        borderRadius: 30,
        background: "rgba(24,22,28,0.82)",
        border: "1.5px solid rgba(243,236,223,0.14)",
        boxShadow: "0 30px 70px rgba(0,0,0,0.55)",
        backdropFilter: "blur(20px)",
        opacity: k,
        transform: `translateY(${(1 - k) * 50 + fy}px) scale(${0.85 + 0.15 * k})`,
      }}
    >
      {children}
    </div>
  );
};

/** Short gold-ringed label under a visual: "Live stream". */
export const Label: React.FC<{ at?: number; top: number; children: React.ReactNode }> = ({ at = 10, top, children }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 14));
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px)` }}>
      <div style={{ padding: "18px 38px", borderRadius: 99, border: `1.5px solid ${C.gold}`, background: "rgba(10,9,12,0.6)", fontSize: 36, fontWeight: 500 }}>{children}</div>
    </div>
  );
};

export { C, p, easeOut, easeInOut, serif, serifItalic, sans };

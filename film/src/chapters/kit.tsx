import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as loadSans } from "@remotion/google-fonts/Geist";

export const serif = loadSerif("normal", { weights: ["400"] }).fontFamily;
export const serifItalic = loadSerif("italic", { weights: ["400"] }).fontFamily;
export const sans = loadSans("normal", { weights: ["400", "500", "600"] }).fontFamily;

export const C = {
  bg: "#09090c",
  panel: "#141318",
  panel2: "#1c1b22",
  line: "rgba(243,236,223,0.12)",
  ivory: "#f3ecdf",
  muted: "rgba(243,236,223,0.62)",
  faint: "rgba(243,236,223,0.38)",
  gold: "#d9bb78",
  goldDeep: "#b8954e",
  red: "#e5484d",
  green: "#3fb37f",
  chatBg: "#0f1512",
  bubbleIn: "#1f2a25",
  bubbleOut: "#1d4a3c",
} as const;

export const CH_FPS = 30;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const p = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function useSpring(from: number, delay = 0, damping = 18) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - from - delay, fps, config: { damping, mass: 0.7 } });
}

/** Soft dark stage with a warm lift, shared by all chapter films. */
export const Stage: React.FC<{ children: React.ReactNode; tint?: string }> = ({ children, tint = "rgba(217,187,120,0.10)" }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 70% 80% at 62% 45%, ${tint}, rgba(0,0,0,0) 70%), linear-gradient(160deg, #0d0c11, #050507)`,
      fontFamily: sans,
      color: C.ivory,
      overflow: "hidden",
    }}
  >
    {children}
  </AbsoluteFill>
);

/** Fade + rise in over `dur` frames starting at `at`, out over 8 frames ending at `until`. */
export function appear(f: number, at: number, until = Infinity, dur = 14, rise = 14) {
  const i = easeOut(p(f, at, at + dur));
  const o = 1 - p(f, until - 8, until);
  return { opacity: i * o, transform: `translateY(${(1 - i) * rise}px)` } as React.CSSProperties;
}

/** Small-caps scene label: "THE USUAL WAY · PDF". */
export const Kicker: React.FC<{ children: React.ReactNode; color?: string; style?: React.CSSProperties }> = ({ children, color = C.gold, style }) => (
  <div style={{ fontFamily: sans, fontWeight: 500, fontSize: 20, letterSpacing: "0.26em", textTransform: "uppercase", color, ...style }}>{brand(children)}</div>
);

export const Headline: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ children, size = 76, style }) => (
  <div style={{ fontFamily: serif, fontSize: size, lineHeight: 1.04, letterSpacing: "-0.01em", ...style }}>{children}</div>
);

export const Em: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ fontFamily: serifItalic, fontStyle: "italic", color: C.gold }}>{children}</span>
);

/** A modern phone, drawn. `w` is the outer width; screen content is clipped. */
export const Phone: React.FC<{ x: number; y: number; w?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w = 300, children, style }) => {
  const h = w * 2.05;
  const r = w * 0.15;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: r,
        background: "#111",
        padding: w * 0.03,
        boxShadow: "0 40px 90px rgba(0,0,0,0.65), 0 0 0 1.5px rgba(255,255,255,0.10), inset 0 0 0 1.5px rgba(255,255,255,0.06)",
        ...style,
      }}
    >
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: r * 0.82, overflow: "hidden", background: "#000" }}>
        {children}
        <div style={{ position: "absolute", top: w * 0.03, left: "50%", width: w * 0.3, height: w * 0.085, marginLeft: -w * 0.15, borderRadius: 99, background: "#000", zIndex: 50 }} />
      </div>
    </div>
  );
};

/** Status bar inside a phone screen. */
export const StatusBar: React.FC<{ color?: string; time?: string }> = ({ color = C.ivory, time = "9:41" }) => (
  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 40, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 26px 0", fontSize: 13, fontWeight: 600, color, zIndex: 40 }}>
    <span>{time}</span>
    <span style={{ display: "flex", gap: 5, alignItems: "center" }}>
      <span style={{ width: 16, height: 10, borderRadius: 2, border: `1.5px solid ${color}`, opacity: 0.9 }} />
    </span>
  </div>
);

/** A fingertip tap: ring that shrinks onto (x, y) at frame `at`. */
export const Tap: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const f = useCurrentFrame();
  const t = p(f, at - 8, at + 10);
  if (t <= 0 || t >= 1) return null;
  const press = t < 0.45 ? t / 0.45 : 1;
  const out = t > 0.45 ? (t - 0.45) / 0.55 : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: x - 22,
        top: y - 22,
        width: 44,
        height: 44,
        borderRadius: 99,
        background: "rgba(255,255,255,0.35)",
        border: "2px solid rgba(255,255,255,0.8)",
        transform: `scale(${1.4 - press * 0.5 + out * 0.6})`,
        opacity: (1 - out) * 0.9,
        zIndex: 60,
      }}
    />
  );
};

/** Progress pips along the bottom of a chapter film. */
export const Steps: React.FC<{ labels: string[]; marks: number[]; x?: number; y?: number; gap?: number; size?: number }> = ({ labels, marks, x = 64, y = 650, gap = 26, size = 18 }) => {
  const f = useCurrentFrame();
  const current = marks.reduce((acc, m, i) => (f >= m ? i : acc), 0);
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", gap, alignItems: "center" }}>
      {labels.map((l, i) => (
        <div key={l} style={{ display: "flex", alignItems: "center", gap: 10, opacity: i === current ? 1 : 0.42 }}>
          <span style={{ width: i === current ? 34 : 10, height: 4, borderRadius: 3, background: i === current ? C.gold : C.ivory }} />
          <span style={{ fontSize: size, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 500 }}>{brand(l)}</span>
        </div>
      ))}
    </div>
  );
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export { interpolate };

/** Keeps the brand spelled "IntellAte" inside uppercased labels. */
export function brand(node: React.ReactNode): React.ReactNode {
  if (typeof node !== "string" || !node.includes("IntellAte")) return node;
  return node.split("IntellAte").flatMap((part, i) =>
    i === 0 ? [part] : [<span key={i} style={{ textTransform: "none", letterSpacing: "0.06em" }}>IntellAte</span>, part],
  );
}

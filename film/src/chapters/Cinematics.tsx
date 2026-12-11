import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C, Kicker, appear, easeOut, p, sans, serif } from "./kit";

/**
 * Chapter 2 · The idea. Besides cards, we build cinematic 3D worlds. Real
 * footage captured from the two live builds, cut to their main moments:
 * Lantern Journey, then the Northbeam office tour. 16 s at 30 fps.
 */

type Cut = { src: string; from: number; len: number; start: number; rate: number; label: string };

const LJ = "media/lantern-journey.mp4";
const NB = "media/office-tour.mp4";

// Source frame numbers refer to the 30 fps captures.
const CUTS: Cut[] = [
  { src: LJ, from: 0, len: 66, start: 0, rate: 1.4, label: "Arrival" },
  { src: LJ, from: 60, len: 54, start: 92, rate: 1.1, label: "The courtyard" },
  { src: LJ, from: 108, len: 54, start: 150, rate: 1.1, label: "Mehndi" },
  { src: LJ, from: 156, len: 54, start: 196, rate: 1.1, label: "Baraat" },
  { src: LJ, from: 204, len: 50, start: 318, rate: 1.0, label: "Lanterns" },
  { src: NB, from: 250, len: 62, start: 0, rate: 0.6, label: "The neighbourhood" },
  { src: NB, from: 306, len: 60, start: 46, rate: 1.1, label: "Reception" },
  { src: NB, from: 360, len: 60, start: 150, rate: 1.2, label: "The studio" },
  { src: NB, from: 414, len: 66, start: 290, rate: 1.1, label: "The portfolio" },
];
const SPLIT = 250;
const END = 480;
const XF = 8; // crossfade frames

const Clip: React.FC<{ c: Cut }> = ({ c }) => {
  const f = useCurrentFrame();
  const local = f - c.from;
  const o = Math.min(p(local, 0, XF), 1 - p(local, c.len - 2, c.len + XF - 2));
  const push = 1.13 + 0.05 * (local / c.len); // also crops the sites' own menu bars
  return (
    <Sequence from={c.from} durationInFrames={c.len + XF}>
      <AbsoluteFill style={{ opacity: o, transform: `scale(${push})` }}>
        <OffthreadVideo src={staticFile(c.src)} startFrom={c.start} playbackRate={c.rate} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
    </Sequence>
  );
};

const Bars: React.FC = () => {
  const f = useCurrentFrame();
  const a = p(f, 0, SPLIT);
  const b = p(f, SPLIT, END);
  return (
    <div style={{ position: "absolute", left: 56, right: 56, top: 34, display: "flex", gap: 10 }}>
      {[a, b].map((v, i) => (
        <div key={i} style={{ flex: 1, height: 4, borderRadius: 4, background: "rgba(255,255,255,0.22)", overflow: "hidden" }}>
          <div style={{ width: `${v * 100}%`, height: "100%", background: C.ivory }} />
        </div>
      ))}
    </div>
  );
};

export const CinematicsFilm: React.FC = () => {
  const f = useCurrentFrame();
  const first = f < SPLIT;
  const cut = [...CUTS].reverse().find((c) => f >= c.from) ?? CUTS[0];
  const titleAt = first ? 6 : SPLIT + 6;
  const until = first ? SPLIT : END + 20;
  const labelK = easeOut(p(f, cut.from + 4, cut.from + 16));
  // Gold wipe between the two worlds.
  const wipe = p(f, SPLIT - 10, SPLIT + 10);
  return (
    <AbsoluteFill style={{ background: "#000", fontFamily: sans, color: C.ivory }}>
      {CUTS.map((c) => (
        <Clip key={c.from} c={c} />
      ))}
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.55), rgba(0,0,0,0) 26%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.82))" }} />
      {wipe > 0 && wipe < 1 && (
        <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(217,187,120,0) ${wipe * 140 - 40}%, rgba(217,187,120,0.85) ${wipe * 140 - 20}%, rgba(0,0,0,0.9) ${wipe * 140}%, rgba(0,0,0,0) ${wipe * 140 + 10}%)` }} />
      )}
      <Bars />
      <div style={{ position: "absolute", left: 56, top: 62 }}>
        <Kicker style={appear(f, 2, END + 20)}>Cinematics · {first ? "1 of 2" : "2 of 2"}</Kicker>
      </div>
      <div style={{ position: "absolute", left: 56, bottom: 56, right: 56 }}>
        <div style={{ fontSize: 22, letterSpacing: "0.2em", textTransform: "uppercase", color: C.gold, opacity: labelK, transform: `translateX(${(1 - labelK) * -16}px)` }}>{cut.label}</div>
        <div style={{ fontFamily: serif, fontSize: 78, lineHeight: 1, marginTop: 12, ...appear(f, titleAt, until, 16, 18) }}>
          {first ? "Lantern Journey" : "Office Tour"}
        </div>
        <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 36, color: C.gold, marginTop: 8, ...appear(f, titleAt + 8, until) }}>
          {first ? "A living invitation, in 3D." : "Anything you can imagine can be virtualised."}
        </div>
      </div>
    </AbsoluteFill>
  );
};

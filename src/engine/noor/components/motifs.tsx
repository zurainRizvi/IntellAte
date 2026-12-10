"use client";

import React from "react";
import type { MotifKind } from "@/engine/schema";
import { toneVars, type PetalTone } from "../format";

/** Motif names the engine understands (mirrors `motifKind` in the schema). */
export const motifNames: MotifKind[] = ["petals", "birds", "lanterns", "stars", "confetti", "leaves", "fireflies", "none"];

/* ---------- Petals (from the original) ---------- */

export function Petals({ tone, amount = 18 }: { tone: PetalTone; amount?: number }) {
  return (
    <div className="nc-petals" aria-hidden style={toneVars(tone) as React.CSSProperties}>
      {Array.from({ length: amount }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${1 + ((i * 3.8) % 100)}%`,
              animationDuration: `${6.5 + (i % 5)}s`,
              animationDelay: `${i * 0.22}s`,
              "--petal-drift": `${i % 2 ? 36 : -28}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ---------- Birds (from the original) ---------- */

function Gull({ flip, size, ink }: { flip: boolean; size: number; ink: string }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.42)}
      viewBox="0 0 72 28"
      aria-hidden
      style={{
        display: "block",
        transform: flip ? "scaleX(-1)" : undefined,
        filter: "drop-shadow(0 1px 1px rgba(255,244,220,0.55)) drop-shadow(0 2px 3px rgba(40,24,12,0.4))",
        overflow: "visible",
      }}
    >
      <path d="M2 16 C12 4 22 8 34 15 C46 6 58 2 70 11 C58 9 48 13 36 18 C26 16 14 18 2 16 Z" fill={ink} />
      <path d="M30 16 L36 15 L34 22 Z" fill={ink} />
    </svg>
  );
}

const FLOCK = [
  { id: "a", top: "6%", size: 46, duration: 18, delay: -2, flip: false, flap: 0.42 },
  { id: "b", top: "28%", size: 22, duration: 24, delay: -11, flip: true, flap: 0.55 },
  { id: "c", top: "14%", size: 30, duration: 16, delay: -7, flip: false, flap: 0.38 },
  { id: "d", top: "42%", size: 18, duration: 27, delay: -15, flip: true, flap: 0.62 },
  { id: "e", top: "22%", size: 38, duration: 20, delay: -4, flip: false, flap: 0.34 },
  { id: "f", top: "34%", size: 16, duration: 22, delay: -18, flip: true, flap: 0.5 },
  { id: "g", top: "10%", size: 24, duration: 19, delay: -9, flip: false, flap: 0.46 },
];

export function Birds({ reduce = false, ink = "#241C18", count = 7 }: { reduce?: boolean; ink?: string; count?: number }) {
  return (
    <div className="nc-birds" aria-hidden>
      {FLOCK.slice(0, count).map((bird) => (
        <div
          key={bird.id}
          className={reduce ? undefined : bird.flip ? "nc-bird-left" : "nc-bird-right"}
          style={{
            position: "absolute",
            top: bird.top,
            left: 0,
            width: "100%",
            pointerEvents: "none",
            animationDuration: `${bird.duration}s`,
            animationDelay: `${bird.delay}s`,
            transform: reduce ? `translateX(${bird.flip ? "68%" : "22%"})` : undefined,
          }}
        >
          <div style={{ width: "fit-content", animationDuration: `${bird.flap}s` }} className={reduce ? undefined : "nc-bird-flap"}>
            <Gull flip={bird.flip} size={bird.size} ink={ink} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Lightweight CSS motifs ---------- */

/** Deterministic pseudo-random in [0,1) so server and client render the same markup. */
function rand(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

type MotifProps = { palette: string[]; amount?: number };

function Lanterns({ palette, amount = 9 }: MotifProps) {
  return (
    <div className="nc-motif nc-motif-lanterns" aria-hidden>
      {Array.from({ length: amount }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${4 + rand(i, 1) * 88}%`,
              "--s": `${12 + Math.round(rand(i, 2) * 14)}px`,
              "--dx": `${Math.round((rand(i, 3) - 0.5) * 50)}px`,
              "--c": palette[i % palette.length],
              animationDuration: `${14 + rand(i, 4) * 10}s`,
              animationDelay: `${-rand(i, 5) * 20}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Stars({ palette, amount = 26 }: MotifProps) {
  return (
    <div className="nc-motif nc-motif-stars" aria-hidden>
      {Array.from({ length: amount }, (_, i) => {
        const spark = i % 6 === 0;
        return (
          <i
            key={i}
            className={spark ? "is-spark" : undefined}
            style={
              {
                left: `${rand(i, 1) * 96 + 2}%`,
                top: `${rand(i, 2) * 70 + 3}%`,
                "--s": spark ? `${10 + Math.round(rand(i, 3) * 8)}px` : `${2 + Math.round(rand(i, 3) * 2)}px`,
                "--c": palette[i % palette.length],
                animationDuration: `${2.2 + rand(i, 4) * 3}s`,
                animationDelay: `${-rand(i, 5) * 5}s`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

function Confetti({ palette, amount = 18 }: MotifProps) {
  return (
    <div className="nc-motif nc-motif-confetti" aria-hidden>
      {Array.from({ length: amount }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${rand(i, 1) * 96 + 2}%`,
              "--dx": `${Math.round((rand(i, 2) - 0.5) * 80)}px`,
              "--c": palette[i % palette.length],
              animationDuration: `${7 + rand(i, 3) * 5}s`,
              animationDelay: `${-rand(i, 4) * 12}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Leaves({ palette, amount = 12 }: MotifProps) {
  return (
    <div className="nc-motif nc-motif-leaves" aria-hidden>
      {Array.from({ length: amount }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${rand(i, 1) * 92 + 2}%`,
              "--s": `${11 + Math.round(rand(i, 2) * 9)}px`,
              "--dx": `${Math.round(18 + rand(i, 3) * 30) * (i % 2 ? 1 : -1)}px`,
              "--c": palette[i % palette.length],
              animationDuration: `${9 + rand(i, 4) * 6}s`,
              animationDelay: `${-rand(i, 5) * 15}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Fireflies({ palette, amount = 16 }: MotifProps) {
  return (
    <div className="nc-motif nc-motif-fireflies" aria-hidden>
      {Array.from({ length: amount }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${rand(i, 1) * 90 + 5}%`,
              top: `${rand(i, 2) * 80 + 10}%`,
              "--s": `${3 + Math.round(rand(i, 3) * 3)}px`,
              "--dx": `${Math.round((rand(i, 4) - 0.5) * 70)}px`,
              "--dy": `${Math.round((rand(i, 5) - 0.5) * 80)}px`,
              "--c": palette[i % palette.length],
              animationDuration: `${4 + rand(i, 6) * 4}s`,
              animationDelay: `${-rand(i, 7) * 8}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Ambient décor for a page, driven by `config.look.motif`.
 * - petals / birds: the original falling petals (birds fly only over the hero),
 * - lanterns, stars, confetti, leaves, fireflies: light CSS motifs,
 * - none: nothing.
 */
export function Ambient({
  motif,
  tone,
  palette,
  amount,
  withBirds = false,
  reduce = false,
}: {
  motif: MotifKind;
  tone: PetalTone;
  /** Colours for the CSS motifs; defaults to the petal tone. */
  palette?: string[];
  /** Relative density (petal count in the original). */
  amount?: number;
  withBirds?: boolean;
  reduce?: boolean;
}) {
  const colours = palette ?? [tone.b, tone.a, tone.e, tone.d];
  switch (motif) {
    case "none":
      return null;
    case "petals":
      return <Petals tone={tone} amount={amount} />;
    case "birds":
      return (
        <>
          <Petals tone={tone} amount={amount} />
          {withBirds && <Birds reduce={reduce} />}
        </>
      );
    case "lanterns":
      return <Lanterns palette={colours} amount={amount ? Math.max(5, Math.round(amount / 2)) : undefined} />;
    case "stars":
      return <Stars palette={colours} amount={amount ? Math.max(14, amount + 6) : undefined} />;
    case "confetti":
      return <Confetti palette={colours} amount={amount} />;
    case "leaves":
      return <Leaves palette={colours} amount={amount ? Math.max(8, Math.round(amount * 0.7)) : undefined} />;
    case "fireflies":
      return <Fireflies palette={colours} amount={amount ? Math.max(10, Math.round(amount * 0.8)) : undefined} />;
    default:
      return null;
  }
}

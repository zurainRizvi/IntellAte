"use client";

import { useReducedMotion } from "framer-motion";
import type { SingleEventTheme } from "./types";

type Motif = SingleEventTheme["motif"];

function ClimbingVine({ side, accent }: { side: "left" | "right"; accent: string }) {
  const flip = side === "right";
  return (
    <svg
      className={`sei-vine sei-vine-${side}`}
      viewBox="0 0 80 520"
      aria-hidden
      style={{ transform: flip ? "scaleX(-1)" : undefined }}
    >
      <path
        className="sei-vine-path"
        d="M28 0 C 18 60, 52 90, 34 150 C 12 220, 58 250, 36 320 C 14 390, 48 430, 30 520"
        fill="none"
        stroke={accent}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.75"
      />
      {[40, 95, 155, 215, 280, 340, 400, 460].map((y, i) => (
        <g key={y} className="sei-leaf" style={{ animationDelay: `${i * 0.35}s` }}>
          <path
            d={`M34 ${y} C 18 ${y - 8}, 8 ${y + 4}, 22 ${y + 14} C 30 ${y + 8}, 34 ${y + 4}, 34 ${y}`}
            fill={i % 2 === 0 ? accent : "#ffffff"}
            stroke={accent}
            strokeWidth="0.6"
            opacity={i % 2 === 0 ? 0.85 : 0.95}
          />
        </g>
      ))}
    </svg>
  );
}

function Balloon({
  cx,
  cy,
  color,
  delay,
  onPop,
  popped,
}: {
  cx: number;
  cy: number;
  color: string;
  delay: number;
  onPop: () => void;
  popped: boolean;
}) {
  if (popped) return null;
  return (
    <g
      className="sei-balloon"
      style={{ animationDelay: `${delay}s` }}
      transform={`translate(${cx} ${cy})`}
      onClick={onPop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onPop();
      }}
      aria-label="Pop balloon"
    >
      <ellipse cx="0" cy="0" rx="18" ry="24" fill={color} opacity="0.92" />
      <ellipse cx="-5" cy="-8" rx="5" ry="8" fill="#fff" opacity="0.35" />
      <path d="M0 24 L0 58" stroke={color} strokeWidth="1.2" opacity="0.7" />
      <path d="M-4 58 Q0 64 4 58" fill="none" stroke={color} strokeWidth="1" />
    </g>
  );
}

function Bird({ flip, size }: { flip?: boolean; size: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.42)}
      viewBox="0 0 72 28"
      aria-hidden
      style={{ transform: flip ? "scaleX(-1)" : undefined, overflow: "visible" }}
    >
      <path
        className="sei-bird-wing"
        d="M2 16 C12 4 22 8 34 15 C46 6 58 2 70 11 C58 9 48 13 36 18 C26 16 14 18 2 16 Z"
        fill="currentColor"
      />
      <path d="M30 16 L36 15 L34 22 Z" fill="currentColor" />
    </svg>
  );
}

function Eagle({ accent }: { accent: string }) {
  return (
    <svg className="sei-eagle" viewBox="0 0 160 70" aria-hidden>
      <path
        d="M8 42 C 40 8, 70 18, 80 34 C 90 18, 120 8, 152 42 C 120 28, 100 38, 80 48 C 60 38, 40 28, 8 42 Z"
        fill={accent}
        opacity="0.88"
      />
      <path d="M74 34 L80 30 L86 34 L80 52 Z" fill={accent} />
    </svg>
  );
}

function Dove({ accent }: { accent: string }) {
  return (
    <svg className="sei-dove" viewBox="0 0 90 50" aria-hidden>
      <path
        d="M10 30 C 22 12, 40 10, 52 22 C 62 10, 78 12, 84 24 C 70 20, 62 28, 52 34 C 40 28, 24 26, 10 30 Z"
        fill={accent}
        opacity="0.9"
      />
      <circle cx="78" cy="22" r="2.2" fill="#3a3028" />
      <path d="M52 34 Q 48 42 44 40" fill="none" stroke={accent} strokeWidth="1.4" />
    </svg>
  );
}

function Bunny({ accent }: { accent: string }) {
  return (
    <svg className="sei-bunny" viewBox="0 0 64 72" aria-hidden>
      <ellipse cx="22" cy="18" rx="7" ry="16" fill={accent} opacity="0.85" />
      <ellipse cx="42" cy="18" rx="7" ry="16" fill={accent} opacity="0.85" />
      <ellipse cx="22" cy="16" rx="3.5" ry="10" fill="#fff" opacity="0.55" />
      <ellipse cx="42" cy="16" rx="3.5" ry="10" fill="#fff" opacity="0.55" />
      <circle cx="32" cy="42" r="18" fill={accent} opacity="0.92" />
      <circle cx="26" cy="40" r="2" fill="#3a3028" />
      <circle cx="38" cy="40" r="2" fill="#3a3028" />
      <ellipse cx="32" cy="46" rx="3" ry="2" fill="#e8a0a8" opacity="0.8" />
    </svg>
  );
}

function Moon({ soft }: { soft: string }) {
  return (
    <svg className="sei-moon" viewBox="0 0 80 80" aria-hidden>
      <circle cx="40" cy="40" r="28" fill={soft} opacity="0.95" />
      <circle cx="52" cy="34" r="24" fill="var(--sei-page, #F7FAFF)" />
    </svg>
  );
}

function FloatingPetals({ accent }: { accent: string }) {
  return (
    <div className="sei-petals" aria-hidden>
      {Array.from({ length: 12 }).map((_, i) => (
        <span
          key={i}
          className="sei-petal"
          style={{
            left: `${6 + ((i * 17) % 88)}%`,
            animationDelay: `${i * 0.7}s`,
            animationDuration: `${9 + (i % 5)}s`,
            background: i % 3 === 0 ? accent : "#fff",
          }}
        />
      ))}
    </div>
  );
}

function MotifScene({
  motif,
  accent,
  soft,
  popped,
  onPop,
}: {
  motif: Motif;
  accent: string;
  soft: string;
  popped: Record<string, boolean>;
  onPop: (id: string) => void;
}) {
  const reduce = useReducedMotion();

  if (motif === "balloons") {
    return (
      <svg className="sei-motif-svg" viewBox="0 0 360 640" aria-hidden={!reduce}>
        <Balloon cx={48} cy={120} color={accent} delay={0} popped={!!popped.b1} onPop={() => onPop("b1")} />
        <Balloon cx={300} cy={90} color={soft} delay={0.6} popped={!!popped.b2} onPop={() => onPop("b2")} />
        <Balloon cx={70} cy={280} color="#E8B4A8" delay={1.1} popped={!!popped.b3} onPop={() => onPop("b3")} />
        <Balloon cx={290} cy={340} color={accent} delay={1.7} popped={!!popped.b4} onPop={() => onPop("b4")} />
        <Balloon cx={180} cy={70} color="#F3C4B8" delay={0.3} popped={!!popped.b5} onPop={() => onPop("b5")} />
      </svg>
    );
  }

  if (motif === "birds") {
    return (
      <div className="sei-birds" aria-hidden style={{ color: accent }}>
        {[
          { id: "a", top: "8%", size: 42, duration: 16, delay: -2, flip: false },
          { id: "b", top: "22%", size: 26, duration: 22, delay: -8, flip: true },
          { id: "c", top: "14%", size: 34, duration: 18, delay: -5, flip: false },
          { id: "d", top: "36%", size: 20, duration: 26, delay: -12, flip: true },
        ].map((bird) => (
          <div
            key={bird.id}
            className={reduce ? undefined : bird.flip ? "sei-fly-left" : "sei-fly-right"}
            style={{
              top: bird.top,
              animationDuration: `${bird.duration}s`,
              animationDelay: `${bird.delay}s`,
              transform: reduce ? `translateX(${bird.flip ? "70%" : "20%"})` : undefined,
            }}
          >
            <div className={reduce ? undefined : "sei-flap"} style={{ animationDuration: "0.45s" }}>
              <Bird flip={bird.flip} size={bird.size} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (motif === "nursery") {
    return (
      <div className="sei-nursery" aria-hidden>
        <div className="sei-moon-wrap">
          <Moon soft={soft} />
        </div>
        <div className="sei-bunny-wrap">
          <Bunny accent={accent} />
        </div>
        <div className="sei-stars">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="sei-star"
              style={{
                left: `${8 + ((i * 23) % 84)}%`,
                top: `${10 + ((i * 37) % 60)}%`,
                animationDelay: `${i * 0.4}s`,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (motif === "laurel") {
    return (
      <div className="sei-laurel" aria-hidden>
        <div className="sei-eagle-wrap">
          <Eagle accent={accent} />
        </div>
        <svg className="sei-wreath" viewBox="0 0 220 120">
          <path
            d="M20 90 C 40 30, 80 10, 110 40"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            opacity="0.8"
          />
          <path
            d="M200 90 C 180 30, 140 10, 110 40"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            opacity="0.8"
          />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <ellipse
                className="sei-leaf"
                cx={35 + i * 14}
                cy={78 - i * 10}
                rx="7"
                ry="12"
                fill={i % 2 ? soft : accent}
                opacity="0.85"
                transform={`rotate(${-35 + i * 8} ${35 + i * 14} ${78 - i * 10})`}
                style={{ animationDelay: `${i * 0.2}s` }}
              />
              <ellipse
                className="sei-leaf"
                cx={185 - i * 14}
                cy={78 - i * 10}
                rx="7"
                ry="12"
                fill={i % 2 ? accent : soft}
                opacity="0.85"
                transform={`rotate(${35 - i * 8} ${185 - i * 14} ${78 - i * 10})`}
                style={{ animationDelay: `${i * 0.2 + 0.1}s` }}
              />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div className="sei-doves" aria-hidden>
      <div className="sei-dove-wrap sei-dove-a">
        <Dove accent={accent} />
      </div>
      <div className="sei-dove-wrap sei-dove-b">
        <Dove accent={soft} />
      </div>
      <div className="sei-glitter">
        {Array.from({ length: 16 }).map((_, i) => (
          <span
            key={i}
            className="sei-spark"
            style={{
              left: `${10 + ((i * 19) % 80)}%`,
              animationDelay: `${i * 0.55}s`,
              animationDuration: `${7 + (i % 4)}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function EventDecor({
  theme,
  popped,
  onPop,
}: {
  theme: SingleEventTheme;
  popped: Record<string, boolean>;
  onPop: (id: string) => void;
}) {
  const c = theme.colors;
  return (
    <div className="sei-decor" aria-hidden={theme.motif !== "balloons"}>
      <ClimbingVine side="left" accent={c.accent} />
      <ClimbingVine side="right" accent={c.accentSoft} />
      <FloatingPetals accent={c.accentSoft} />
      <MotifScene
        motif={theme.motif}
        accent={c.accent}
        soft={c.accentSoft}
        popped={popped}
        onPop={onPop}
      />
    </div>
  );
}

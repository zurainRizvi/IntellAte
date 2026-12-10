"use client";

import { useRef, type CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Hint, Shell, easeInOutCubic, easeOutCubic, rubber, springOut, useCopy, useDrag, useEntranceCore, useProgress } from "./shared";

/** Rolled parchment with a wax tie; drag down to unroll it. */
export function ScrollEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 1200);
  const copy = useCopy(props.config, props.locale);
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const span = useRef(480);
  const startP = useRef(0);

  const drive = useProgress((p) => {
    const v = Math.max(0, p);
    const px = Math.min(v, 1.06) * span.current;
    if (roll.current) roll.current.style.transform = `translateY(${px.toFixed(1)}px)`;
    if (sheet.current) sheet.current.style.clipPath = `inset(0 0 ${Math.max(0, span.current - px).toFixed(1)}px 0)`;
    root.current?.style.setProperty("--p", Math.min(1, v).toFixed(4));
  });

  const measure = () => {
    span.current = sheet.current?.clientHeight || 480;
  };

  const complete = () => {
    if (!core.open()) return;
    measure();
    drive.to(1, 360, easeOutCubic, () => {
      core.later(260, () => drive.to(0, 480, easeInOutCubic));
    });
  };

  const pointer = useDrag({
    enabled: () => !core.isOpened(),
    start: () => {
      core.touch();
      measure();
      drive.stop();
      startP.current = drive.p;
    },
    move: (_dx, dy) => {
      drive.set(rubber(Math.max(0, startP.current + dy / (span.current * 0.85)), 1));
    },
    end: (_dx, _dy, { moved }) => {
      if (drive.p >= 0.55) return complete();
      if (!moved) {
        drive.to(0.08, 220, easeOutCubic, () => drive.to(0, 600, springOut));
        return;
      }
      drive.to(0, 700, springOut);
    },
  });

  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-scr ent-fades"
      label={copy.label}
      onActivate={complete}
      rootRef={root}
      style={{ "--exit-delay": "980ms", "--exit-dur": "220ms" } as CSSProperties}
      {...pointer}
    >
      <p className="ent-scr-kicker" dir={copy.dir}>
        {copy.monthYear}
      </p>
      <div className="ent-scr-scroll">
        <div ref={sheet} className="ent-scr-sheet" style={{ clipPath: "inset(0 0 100% 0)" }}>
          <div className="ent-scr-copy" dir={copy.dir}>
            <svg className="ent-scr-orn" viewBox="0 0 120 16" aria-hidden="true">
              <path d="M2 8H46M74 8H118" />
              <path d="M60 2L66 8L60 14L54 8Z" />
              <circle cx="48" cy="8" r="1.6" />
              <circle cx="72" cy="8" r="1.6" />
            </svg>
            <span className="ent-display ent-scr-name">{copy.primary}</span>
            {copy.secondary ? (
              <>
                <span className="ent-display ent-scr-amp">{copy.amp}</span>
                <span className="ent-display ent-scr-name">{copy.secondary}</span>
              </>
            ) : null}
            <span className="ent-scr-headline">{copy.headline}</span>
            <span className="ent-scr-date">{copy.monthYear}</span>
            <svg className="ent-scr-orn" viewBox="0 0 120 16" aria-hidden="true">
              <path d="M2 8H46M74 8H118" />
              <path d="M60 2L66 8L60 14L54 8Z" />
            </svg>
          </div>
        </div>
        <div className="ent-scr-rod ent-scr-rod--top">
          <span className="ent-scr-finial ent-scr-finial--l" />
          <span className="ent-scr-finial ent-scr-finial--r" />
        </div>
        <div ref={roll} className="ent-scr-rollwrap">
          <div className="ent-scr-curl" />
          <div className="ent-scr-rod ent-scr-rod--roll">
            <span className="ent-scr-finial ent-scr-finial--l" />
            <span className="ent-scr-finial ent-scr-finial--r" />
          </div>
        </div>
        <div className="ent-scr-tie">
          <span className="ent-scr-tie__cord" />
          <span className="ent-scr-tie__wax">
            <span className="ent-display">{copy.initials}</span>
          </span>
        </div>
      </div>
      <Hint show={!core.touched} label={copy.label} motion="down" dir={copy.dir} />
    </Shell>
  );
}

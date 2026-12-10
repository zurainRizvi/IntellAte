"use client";

import type { ReactNode } from "react";

/**
 * Paper envelope shared by the seal and ribbon entrances. Colours come from
 * --paper and the palette; the flap and letter animate when the entrance root
 * is in data-phase="open" (timed by --flap-delay / --letter-delay).
 */
export function Envelope({
  initials,
  names,
  dir,
  children,
}: {
  initials: string;
  names: string;
  dir: "ltr" | "rtl";
  children?: ReactNode;
}) {
  return (
    <div className="ent-env">
      <div className="ent-env-back" />
      <div className="ent-env-letter">
        <span className="ent-display ent-env-letter__mono">{initials}</span>
        <span className="ent-display ent-env-letter__names" dir={dir}>
          {names}
        </span>
      </div>
      <svg className="ent-env-pocket" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0L50 74L100 0V140H0Z" className="ent-env-paper" />
        <path d="M0 140L50 66L100 140" className="ent-env-fold" vectorEffect="non-scaling-stroke" />
        <path d="M0 0L46 70M100 0L54 70" className="ent-env-fold ent-env-fold--soft" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="ent-env-flap">
        <svg className="ent-env-flap__face" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H100L56 74Q50 79 44 74Z" className="ent-env-paper ent-env-paper--flap" />
          <path d="M0 0L44 74Q50 79 56 74L100 0" className="ent-env-edge" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg className="ent-env-flap__face ent-env-flap__face--in" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H100L56 74Q50 79 44 74Z" className="ent-env-paper ent-env-paper--inside" />
        </svg>
      </div>
      {children}
    </div>
  );
}

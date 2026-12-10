"use client";

import type { CSSProperties } from "react";
import { mediaUrl } from "@/engine/noor/format";
import type { EntranceProps } from "./types";
import { Shell, useCopy, useEntranceCore } from "./shared";

/**
 * The one entrance every card uses: the opening still, the names, and a large
 * play button. A single click, tap, Enter or Space starts the card (music and
 * opening film begin inside that gesture, so browsers allow sound).
 */
export function PlayEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, props.reducedMotion ? 400 : 700);
  const copy = useCopy(props.config, props.locale);
  const poster = mediaUrl(props.config.media.opening?.poster, props.config.media.version);
  const label = props.locale === "ur" ? "چلائیں" : "Tap to play";
  const open = () => {
    core.open();
  };
  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-play ent-fades"
      label={`${label} · ${copy.primary}`}
      onActivate={open}
      onPointerUp={open}
      style={{ "--exit-delay": "0ms", "--exit-dur": props.reducedMotion ? "380ms" : "650ms" } as CSSProperties}
    >
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element -- still behind the play button
        <img className="ent-play__still" src={poster} alt="" draggable={false} />
      ) : (
        <div className="ent-play__wash" aria-hidden="true" />
      )}
      <div className="ent-play__shade" aria-hidden="true" />
      <div className="ent-play__content">
        <span className="ent-play__eyebrow" dir={copy.dir}>
          {copy.monthYear}
        </span>
        <span className="ent-play__names ent-display" dir={copy.dir}>
          {copy.primary}
          {copy.secondary ? (
            <>
              <span className="ent-play__amp"> {copy.amp} </span>
              {copy.secondary}
            </>
          ) : null}
        </span>
        <span className="ent-play__button" aria-hidden="true">
          <span className="ent-play__ring" />
          <svg viewBox="0 0 24 24" width="30" height="30">
            <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
          </svg>
        </span>
        <span className="ent-play__label" dir={copy.dir}>
          {label}
        </span>
      </div>
    </Shell>
  );
}

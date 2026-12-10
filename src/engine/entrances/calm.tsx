"use client";

import type { CSSProperties } from "react";
import type { EntranceProps } from "./types";
import { Shell, useCopy, useEntranceCore } from "./shared";

/**
 * Reduced-motion entrance shared by every kind: a still monogram card, one tap
 * (or Enter/Space) to open, then a plain fade.
 */
export function CalmEntrance(props: EntranceProps) {
  const core = useEntranceCore(props, 520);
  const copy = useCopy(props.config, props.locale);
  const open = () => {
    core.open();
  };
  return (
    <Shell
      props={props}
      phase={core.phase}
      className="ent-calm ent-fades"
      label={copy.label}
      onActivate={open}
      style={{ "--exit-delay": "0ms", "--exit-dur": "500ms" } as CSSProperties}
      onPointerUp={open}
    >
      <div className="ent-calm__frame">
        <span className="ent-display ent-calm__initials">{copy.initials}</span>
        <span className="ent-calm__names ent-display" dir={copy.dir}>
          {copy.primary}
          {copy.secondary ? <span className="ent-calm__amp"> {copy.amp} </span> : null}
          {copy.secondary}
        </span>
        <span className="ent-calm__date" dir={copy.dir}>
          {copy.monthYear}
        </span>
      </div>
      <div className="ent-hint" data-show="true" aria-hidden="true">
        <span className="ent-hint__label" dir={copy.dir}>
          {copy.label}
        </span>
      </div>
    </Shell>
  );
}

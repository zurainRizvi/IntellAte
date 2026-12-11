"use client";

import type { EntranceKind } from "@/engine/schema";
import type { EntranceProps } from "./types";
import { CalmEntrance } from "./calm";
import { CurtainEntrance } from "./curtain";
import { GateEntrance } from "./gate";
import { JharokaEntrance } from "./jharoka";
import { LanternEntrance } from "./lantern";
import { PetalsEntrance } from "./petals";
import { RibbonEntrance } from "./ribbon";
import { ScrollEntrance } from "./scroll";
import { SealEntrance } from "./seal";
import { StarfieldEntrance } from "./starfield";

export type { EntranceProps } from "./types";
export { PlayEntrance } from "./play";

/**
 * The closed state of every invitation. Picks the entrance for `kind`; with
 * `reducedMotion` every kind becomes the same calm single-tap fade.
 * The parent must be positioned (the entrance is `position: absolute; inset: 0`).
 */
export function Entrance({ kind, ...props }: EntranceProps & { kind: EntranceKind }) {
  if (props.reducedMotion) return <CalmEntrance {...props} />;
  switch (kind) {
    case "curtain":
      return <CurtainEntrance {...props} />;
    case "seal":
      return <SealEntrance {...props} />;
    case "jharoka":
      return <JharokaEntrance {...props} />;
    case "ribbon":
      return <RibbonEntrance {...props} />;
    case "scroll":
      return <ScrollEntrance {...props} />;
    case "lantern":
      return <LanternEntrance {...props} />;
    case "petals":
      return <PetalsEntrance {...props} />;
    case "gate":
      return <GateEntrance {...props} />;
    case "starfield":
      return <StarfieldEntrance {...props} />;
    default:
      return <CalmEntrance {...props} />;
  }
}

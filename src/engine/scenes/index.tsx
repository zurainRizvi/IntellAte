"use client";

import Blueprint from "./blueprint";
import Fireworks from "./fireworks";
import IsometricHouse from "./isometric-house";
import Kaleidoscope from "./kaleidoscope";
import LineartArch from "./lineart-arch";
import PapercutMobile from "./papercut-mobile";
import SketchCouple from "./sketch-couple";
import SketchRings from "./sketch-rings";
import type { SceneProps } from "./types";

/**
 * Renders the code scene named by config.look.scene. Returns null for "video"
 * (footage-led cards). Implementations live in ./<kind>.tsx.
 */
export function Scene(props: SceneProps) {
  switch (props.config.look.scene) {
    case "lineart-arch":
      return <LineartArch {...props} />;
    case "kaleidoscope":
      return <Kaleidoscope {...props} />;
    case "sketch-rings":
      return <SketchRings {...props} />;
    case "papercut-mobile":
      return <PapercutMobile {...props} />;
    case "fireworks":
      return <Fireworks {...props} />;
    case "sketch-couple":
      return <SketchCouple {...props} />;
    case "blueprint":
      return <Blueprint {...props} />;
    case "isometric-house":
      return <IsometricHouse {...props} />;
    default:
      return null;
  }
}

export type { SceneProps } from "./types";

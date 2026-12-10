import type { CardConfig } from "@/engine/schema";

/**
 * Every invitation arrives closed. An entrance is the full-screen interaction
 * the guest performs to open it. It must:
 * - fill its parent (the card viewport, typically 390×844; never the window),
 * - work with touch, mouse, and keyboard (Enter/Space as a fallback gesture),
 * - read colours, names and initials from `config` (never hardcode people),
 * - call `onOpen()` exactly once when the gesture completes, then play its own
 *   exit (≤ 1.2s) and render nothing after `onDone()` is called,
 * - respect `reducedMotion` with a simple fade and a single tap to open.
 *
 * `onOpen` is the moment the engine may start music/opening video (it is a
 * user gesture, so autoplay with sound is allowed). `onDone` unmounts it.
 */
export type EntranceProps = {
  config: CardConfig;
  locale: "en" | "ur";
  reducedMotion: boolean;
  onOpen: () => void;
  onDone: () => void;
};

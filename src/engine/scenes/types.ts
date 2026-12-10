import type { CardConfig, SceneKind } from "@/engine/schema";

/**
 * Contract for code-made motion scenes.
 *
 * A scene fills its positioned parent (position:absolute; inset:0) and is
 * purely visual (aria-hidden). It must:
 * - draw only from `config.look.colors` (and its own constants), never theme tokens;
 * - start its signature motion when `playing` turns true, and pause when false;
 * - render a finished still frame when `reducedMotion` is true;
 * - stay light: SVG/CSS or one <canvas>, no images, no network requests.
 */
export type SceneProps = {
  config: CardConfig;
  /** Where it is shown: the full-screen opening, the hero behind names, or an event card window. */
  slot: "opening" | "hero" | "event";
  /** For slot "event": which event (scenes may vary the composition per event). */
  eventIndex?: number;
  playing: boolean;
  reducedMotion: boolean;
};

export type SceneComponent = (props: SceneProps) => React.ReactNode;
export type { SceneKind };

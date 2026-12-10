import type { CardConfig } from "@/engine/schema";

/**
 * Lab-only stress variants of a real config, for checking that the engine
 * still looks intentional when a card is sparse.
 */
export type LabVariant = "minimal";

export const labVariants: LabVariant[] = ["minimal"];

/** One event, no video anywhere (opening, closing, event), lanterns motif. */
function minimal(base: CardConfig): CardConfig {
  const first = base.events[0];
  return {
    ...base,
    events: [
      {
        ...first,
        look: { ...first.look, video: undefined, poster: undefined },
      },
    ],
    look: { ...base.look, motif: "lanterns" },
    media: { ...base.media, opening: undefined, closing: undefined },
  };
}

export function applyVariant(base: CardConfig, variant: string | undefined): CardConfig {
  switch (variant) {
    case "minimal":
      return minimal(base);
    default:
      return base;
  }
}

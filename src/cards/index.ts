import type { CardConfig } from "@/engine/schema";
import { noorESafar } from "./noor-e-safar";

/** Every card config the engine can render, keyed by design slug. */
export const cardConfigs: Record<string, CardConfig> = {
  [noorESafar.design]: noorESafar,
};

export function getCardConfig(slug: string): CardConfig | undefined {
  return cardConfigs[slug];
}

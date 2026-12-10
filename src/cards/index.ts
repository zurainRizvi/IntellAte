import type { CardConfig } from "@/engine/schema";
import { northbeamGala, northbeamHandover, northbeamOpening } from "./business";
import { gulnar } from "./gulnar";
import { chandiSaal, dholakRaat, jashn, kangan, mehr, pehliKiran } from "./life-events";
import { noorESafar } from "./noor-e-safar";
import { rangMahal } from "./rang-mahal";
import { sehra } from "./sehra";
import { shaam } from "./shaam";
import { sitara } from "./sitara";

const all: CardConfig[] = [
  // Weddings
  noorESafar,
  sehra,
  rangMahal,
  sitara,
  gulnar,
  shaam,
  // Life events
  mehr,
  dholakRaat,
  kangan,
  pehliKiran,
  jashn,
  chandiSaal,
  // Business
  northbeamOpening,
  northbeamHandover,
  northbeamGala,
];

/** Every card config the engine can render, keyed by design slug. */
export const cardConfigs: Record<string, CardConfig> = Object.fromEntries(all.map((c) => [c.design, c]));

export function getCardConfig(slug: string): CardConfig | undefined {
  return cardConfigs[slug];
}

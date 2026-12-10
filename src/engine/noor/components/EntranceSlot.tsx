"use client";

import React from "react";
import { PlayEntrance } from "@/engine/entrances";
import { useCard } from "../context";

/**
 * Renders the card's entrance inside the opening stage (fills the card
 * viewport, never the window). The parent layer is positioned.
 * Every card opens with the same simple play screen (one click or tap). The
 * gesture entrances stay in `@/engine/entrances` for the entrance lab.
 */
export function EntranceSlot({
  reducedMotion,
  onOpen,
  onDone,
}: {
  reducedMotion: boolean;
  onOpen: () => void;
  onDone: () => void;
}) {
  const { config, locale } = useCard();
  return (
    <PlayEntrance
      config={config}
      locale={locale}
      reducedMotion={reducedMotion}
      onOpen={onOpen}
      onDone={onDone}
    />
  );
}

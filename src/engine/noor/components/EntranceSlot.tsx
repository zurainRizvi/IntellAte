"use client";

import React from "react";
import { Entrance } from "@/engine/entrances";
import { useCard } from "../context";

/**
 * Renders the card's entrance inside the opening stage (fills the card
 * viewport, never the window). The parent layer is positioned.
 * `@/engine/entrances/fallback` stays available as a dependency-free stand-in.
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
    <Entrance
      kind={config.entrance.kind}
      config={config}
      locale={locale}
      reducedMotion={reducedMotion}
      onOpen={onOpen}
      onDone={onDone}
    />
  );
}

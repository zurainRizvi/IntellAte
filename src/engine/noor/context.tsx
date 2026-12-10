"use client";

import React, { createContext, useContext, useMemo, useRef, useState } from "react";
import type { CardConfig } from "@/engine/schema";
import { tx, type Text } from "@/engine/schema";
import { ui, type Locale, type UiKey } from "./i18n";

/** Per-card session state that must survive page remounts (LazySnap) but not reloads. */
export type CardSession = {
  playedIntros: Set<string>;
  closingDone: boolean;
};

export type CardContextValue = {
  config: CardConfig;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  isRtl: boolean;
  embed: boolean;
  /** The snap-scrolling column. Replaces the original document.querySelector('main'). */
  scrollerRef: React.RefObject<HTMLElement | null>;
  session: React.RefObject<CardSession>;
  /** Engine UI string in the current locale. */
  t: (key: UiKey) => string;
  /** Config text in the current locale (English fallback). */
  text: (value: Text | undefined) => string;
};

const CardContext = createContext<CardContextValue | null>(null);

export function CardProvider({
  config,
  embed = false,
  scrollerRef,
  children,
}: {
  config: CardConfig;
  embed?: boolean;
  scrollerRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(config.locale.default);
  const ownScroller = useRef<HTMLElement | null>(null);
  const session = useRef<CardSession>({ playedIntros: new Set(), closingDone: false });
  const scroller = scrollerRef ?? ownScroller;
  const bilingual = config.locale.bilingual;

  const value = useMemo<CardContextValue>(() => {
    const setLocale = (next: Locale) => setLocaleState(bilingual ? next : config.locale.default);
    return {
      config,
      locale,
      setLocale,
      isRtl: locale === "ur",
      embed,
      scrollerRef: scroller,
      session,
      t: (key) => ui(locale, key),
      text: (v) => tx(v, locale),
    };
  }, [config, locale, embed, scroller, bilingual]);

  return <CardContext.Provider value={value}>{children}</CardContext.Provider>;
}

export function useCard(): CardContextValue {
  const ctx = useContext(CardContext);
  if (!ctx) throw new Error("useCard() must be used inside <CardProvider>.");
  return ctx;
}

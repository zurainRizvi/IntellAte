"use client";

import { useEffect, useState } from "react";
import { NoorCard } from "@/engine/noor";
import { cardConfig, type CardConfig } from "@/engine/schema";

export const LIVE_MESSAGE = "intellate:card-draft";

/**
 * Renders a card. With `live`, it also accepts draft configs posted by the
 * parent page (the order studio) — same origin only, schema-validated.
 */
export function LiveCard({ initial, embed, live }: { initial: CardConfig; embed: boolean; live: boolean }) {
  const [config, setConfig] = useState(initial);

  useEffect(() => {
    if (!live) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as { type?: string; config?: unknown };
      if (data?.type !== LIVE_MESSAGE) return;
      const parsed = cardConfig.safeParse(data.config);
      if (parsed.success) setConfig(parsed.data);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: `${LIVE_MESSAGE}:ready` }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [live]);

  return <NoorCard config={config} embed={embed} />;
}

"use client";

import React, { useEffect, useState } from "react";
import { useCard } from "../context";
import { alpha, blushTone, isWedding, localDigits } from "../format";
import { Ornament, Page, Panel, ScrollDownHint } from "./shared";
import { Ambient } from "./motifs";

export default function Countdown() {
  const { config, isRtl, locale, t } = useCard();
  const { colors } = config.look;
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(config.countdownTarget).getTime();
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [config.countdownTarget]);

  const ms = left ?? 0;
  const values = [Math.floor(ms / 86400000), Math.floor(ms / 3600000) % 24, Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60];
  const labels = [t("days"), t("hours"), t("minutes"), t("seconds")];
  const accent = colors.blush;

  return (
    <Page
      className="nc-count"
      style={{
        backgroundColor: colors.pageDeep,
        color: colors.ink,
        padding: "max(72px, calc(env(safe-area-inset-top, 0px) + 64px)) 16px max(56px, calc(env(safe-area-inset-bottom, 0px) + 48px))",
        overflow: "hidden",
      }}
    >
      {/* The configured background frames the panel; it never sits under text. */}
      <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 0, background: config.look.countdownBg }} />
      <Ambient motif={config.look.motif} tone={blushTone(colors)} amount={12} palette={[colors.blush, colors.gold, colors.blushSoft]} />
      <Panel dir={isRtl ? "rtl" : "ltr"} lang={locale} style={{ ["--nc-count-line" as string]: colors.goldLine }}>
        <p className="nc-eyebrow" style={{ color: accent }}>
          {isWedding(config) ? t("untilForever") : t("countdownBegins")}
        </p>
        <h2 style={{ color: colors.ink, margin: "10px 0 0" }}>{t("countingDays")}</h2>
        <Ornament color={accent} />
        <div className="nc-count-grid" style={{ maxWidth: 320 }}>
          {values.map((n, i) => (
            <span key={i}>
              <strong style={{ color: accent }} suppressHydrationWarning>
                {left == null ? "--" : localDigits(String(n).padStart(2, "0"), locale)}
              </strong>
              <small style={{ color: colors.muted, fontFamily: isRtl ? "var(--nc-rtl)" : undefined, letterSpacing: isRtl ? 0 : undefined, fontSize: isRtl ? 13 : undefined }}>
                {labels[i]}
              </small>
            </span>
          ))}
        </div>
      </Panel>
      <ScrollDownHint color={accent} glow={alpha(accent, 55)} surface={colors.cardSolid} />
    </Page>
  );
}

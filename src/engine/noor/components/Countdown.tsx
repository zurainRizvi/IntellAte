"use client";

import React, { useEffect, useState } from "react";
import { useCard } from "../context";
import { alpha, blushTone, isWedding } from "../format";
import { Ornament, Page, ScrollDownHint } from "./shared";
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
        borderTop: `1px solid ${colors.blushLine}`,
        padding: 0,
        overflow: "hidden",
      }}
    >
      <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 0, background: config.look.countdownBg }} />
      <Ambient motif={config.look.motif} tone={blushTone(colors)} amount={20} palette={[colors.blush, colors.gold, colors.blushSoft]} />
      <div
        dir={isRtl ? "rtl" : "ltr"}
        lang={locale}
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          height: "100%",
          minHeight: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          padding: isRtl
            ? "clamp(78px, 15vh, 124px) 22px max(52px, calc(env(safe-area-inset-bottom, 0px) + 44px))"
            : "clamp(84px, 14.5vh, 128px) 26px max(52px, calc(env(safe-area-inset-bottom, 0px) + 44px))",
        }}
      >
        <p className="nc-eyebrow" style={{ color: accent, letterSpacing: isRtl ? "0.12em" : "0.28em", marginBottom: 8 }}>
          {isWedding(config) ? t("untilForever") : t("countdownBegins")}
        </p>
        <h2
          style={{
            color: colors.ink,
            margin: "6px 0 12px",
            fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
            fontSize: isRtl ? "clamp(26px, 7vw, 34px)" : undefined,
            lineHeight: isRtl ? 1.65 : 1.15,
          }}
        >
          {t("countingDays")}
        </h2>
        <Ornament color={accent} />
        <div className="nc-count-grid" style={{ marginTop: 4, maxWidth: 340 }}>
          {values.map((n, i) => (
            <span key={i}>
              <strong style={{ color: accent, fontVariantNumeric: "tabular-nums" }} suppressHydrationWarning>
                {left == null ? "--" : String(n).padStart(2, "0")}
              </strong>
              <small
                style={{
                  color: colors.muted,
                  letterSpacing: isRtl ? "0.04em" : "0.16em",
                  fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                  fontSize: isRtl ? 12 : undefined,
                }}
              >
                {labels[i]}
              </small>
            </span>
          ))}
        </div>
      </div>
      <ScrollDownHint color={accent} glow={alpha(accent, 55)} />
    </Page>
  );
}

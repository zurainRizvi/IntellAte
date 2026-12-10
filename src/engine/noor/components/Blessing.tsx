"use client";

import React from "react";
import { useCard } from "../context";
import { alpha, flowerTone } from "../format";
import { Ornament, Page, ScrollDownHint } from "./shared";
import { BotanicalClimber, ScheduleBow } from "./botanicals";
import { Ambient } from "./motifs";

/** Bismillah + verse page. Rendered only when config.blessing is set. */
export default function Blessing() {
  const { config, isRtl, locale, t, text } = useCard();
  const blessing = config.blessing;
  if (!blessing) return null;
  const { colors } = config.look;

  return (
    <Page
      className="nc-blessing"
      style={{
        background: colors.card,
        color: colors.ink,
        borderTop: `1px solid ${colors.goldLine}`,
        padding: 0,
        position: "relative",
        overflow: isRtl ? "visible" : "hidden",
        height: isRtl ? "auto" : undefined,
        minHeight: "var(--app-h, 100svh)",
        maxHeight: isRtl ? "none" : undefined,
        justifyContent: "flex-start",
      }}
    >
      <BotanicalClimber flower={config.look.blessingFlower} />
      <Ambient motif={config.look.motif} tone={flowerTone(config.look.blessingFlower)} amount={22} />
      <ScheduleBow isRtl={isRtl} />

      <div
        dir={isRtl ? "rtl" : "ltr"}
        lang={locale}
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          minHeight: "var(--app-h, 100svh)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: isRtl ? "flex-start" : "center",
          padding: isRtl
            ? "clamp(88px, 12vh, 112px) 28px max(28px, calc(env(safe-area-inset-bottom, 0px) + 20px))"
            : "clamp(104px, 14.5vh, 132px) 30px max(28px, calc(env(safe-area-inset-bottom, 0px) + 20px))",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flex: isRtl ? "0 1 auto" : "1 1 auto",
            justifyContent: "center",
            minHeight: 0,
          }}
        >
          <p className="nc-eyebrow" style={{ color: colors.gold, letterSpacing: isRtl ? "0.1em" : undefined }}>
            {t("inTheNameOfAllah")}
          </p>
          <p
            lang="ar"
            style={{ color: colors.ink, margin: isRtl ? "8px 0" : "12px 0", fontSize: isRtl ? 26 : 28, lineHeight: 1.9, fontFamily: "'Amiri', serif" }}
          >
            {blessing.arabic}
          </p>
          <Ornament />
          <h2
            style={{
              color: colors.ink,
              margin: isRtl ? "10px 0 8px" : "14px 0 10px",
              fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
              lineHeight: isRtl ? 1.65 : undefined,
            }}
          >
            {t("withLoveWeBegin")}
          </h2>
          <p
            className="nc-copy"
            style={{
              color: colors.inkSoft,
              maxWidth: 300,
              margin: "0 auto",
              fontSize: isRtl ? 15 : 17,
              lineHeight: isRtl ? 1.85 : 1.7,
              fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
            }}
          >
            {text(blessing.dua)}
          </p>
          <blockquote
            dir="rtl"
            lang="ar"
            style={{
              marginTop: isRtl ? 18 : 28,
              fontFamily: "'Amiri', serif",
              fontSize: 20,
              lineHeight: isRtl ? 1.95 : 2.05,
              color: colors.ink,
              maxWidth: 300,
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            {blessing.verseArabic}
          </blockquote>
          <p
            style={{
              margin: "12px auto 0",
              maxWidth: 300,
              color: colors.inkSoft,
              fontSize: 15,
              lineHeight: isRtl ? 1.9 : 1.7,
              fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
              fontStyle: isRtl ? "normal" : "italic",
              textAlign: "center",
              overflowWrap: "break-word",
            }}
          >
            {text(blessing.verseMeaning)}
          </p>
          <small
            style={{
              display: "block",
              marginTop: 12,
              color: colors.muted,
              letterSpacing: isRtl ? "0.04em" : "0.12em",
              fontSize: isRtl ? 12 : 10,
              fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
              lineHeight: isRtl ? 1.7 : undefined,
            }}
          >
            {text(blessing.verseReference)}
          </small>
        </div>
        <ScrollDownHint
          placement="afterContent"
          color={colors.gold}
          glow={alpha(colors.gold, 55)}
          style={{ flexShrink: 0, marginTop: isRtl ? 28 : 18, paddingBottom: 8 }}
        />
      </div>
    </Page>
  );
}

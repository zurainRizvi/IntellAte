"use client";

import React from "react";
import { useCard } from "../context";
import { alpha, flowerTone } from "../format";
import { Ornament, Page, ScrollDownHint } from "./shared";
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
        padding: 0,
        position: "relative",
        overflow: isRtl ? "visible" : "hidden",
        height: isRtl ? "auto" : undefined,
        minHeight: "var(--app-h, 100svh)",
        maxHeight: isRtl ? "none" : undefined,
        justifyContent: "flex-start",
      }}
    >
      <Ambient motif={config.look.motif} tone={flowerTone(config.look.blessingFlower)} amount={10} />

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
          justifyContent: "center",
          padding: "max(80px, calc(env(safe-area-inset-top, 0px) + 72px)) 28px max(28px, calc(env(safe-area-inset-bottom, 0px) + 20px))",
          textAlign: "center",
        }}
      >
        <div style={{ width: "100%", maxWidth: 330, display: "flex", flexDirection: "column", alignItems: "center", flex: "1 1 auto", justifyContent: "center" }}>
          <p className="nc-eyebrow" style={{ color: colors.gold }}>
            {t("inTheNameOfAllah")}
          </p>
          <p lang="ar" dir="rtl" style={{ color: colors.ink, margin: "12px 0 0", fontSize: 30, lineHeight: 1.8, fontFamily: "'Amiri', serif" }}>
            {blessing.arabic}
          </p>
          <Ornament />
          <h2 style={{ color: colors.ink, margin: "0 0 12px" }}>{t("withLoveWeBegin")}</h2>
          <p className="nc-body" style={{ color: colors.inkSoft, maxWidth: 300 }}>
            {text(blessing.dua)}
          </p>
          <blockquote
            dir="rtl"
            lang="ar"
            style={{ margin: "24px auto 0", fontFamily: "'Amiri', serif", fontSize: 21, lineHeight: 2, color: colors.ink, maxWidth: 310 }}
          >
            {blessing.verseArabic}
          </blockquote>
          <p className="nc-lede" style={{ margin: "10px auto 0", maxWidth: 300, color: colors.inkSoft, fontSize: 16, lineHeight: 1.55 }}>
            {text(blessing.verseMeaning)}
          </p>
          <p className="nc-eyebrow" style={{ marginTop: 14, color: colors.muted }}>
            {text(blessing.verseReference)}
          </p>
        </div>
        <ScrollDownHint
          placement="afterContent"
          color={colors.gold}
          glow={alpha(colors.gold, 55)}
          style={{ flexShrink: 0, marginTop: 20, paddingBottom: 8 }}
        />
      </div>
    </Page>
  );
}

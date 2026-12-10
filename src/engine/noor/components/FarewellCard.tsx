"use client";

import React from "react";
import { useCard } from "../context";
import { alpha, flowerTone, isWedding } from "../format";
import { Ornament, Page, ScrollDownHint } from "./shared";
import { BotanicalClimber, ScheduleBow } from "./botanicals";
import { Ambient } from "./motifs";

/** "Barakallahu lakuma…" — the prophetic dua for a newly married couple. Shown on wedding cards with a blessing. */
const WEDDING_DUA = "بَارَكَ اللَّهُ لَكُمَا وَبَارَكَ عَلَيْكُمَا وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ";

/** Splits "Your presence, our joy." so the second clause takes the accent colour. */
function splitTitle(title: string): [string, string] {
  const at = Math.max(title.lastIndexOf(", "), title.lastIndexOf("، "));
  if (at > 0) return [title.slice(0, at + 2), title.slice(at + 2)];
  const amp = title.lastIndexOf(" & ");
  if (amp > 0) return [title.slice(0, amp + 1), title.slice(amp + 1)];
  return ["", title];
}

export default function FarewellCard() {
  const { config, isRtl, locale, t, text } = useCard();
  const fw = config.look.farewell;
  const { colors } = config.look;
  const [lead, accentPart] = splitTitle(text(config.farewell.title));
  const showDua = Boolean(config.blessing) && isWedding(config);

  return (
    <Page
      className="nc-farewell"
      style={{
        background: fw.bg,
        borderTop: `1px solid ${fw.border}`,
        width: "100%",
        padding: 0,
        position: "relative",
        overflow: "hidden",
        color: colors.ink,
        justifyContent: "flex-start",
      }}
    >
      <BotanicalClimber flower={fw.flower} />
      <Ambient motif={config.look.motif} tone={flowerTone(fw.flower)} amount={24} palette={[fw.accent, fw.accentDeep, fw.flower.secondary]} />
      <ScheduleBow isRtl={isRtl} />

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
          justifyContent: "center",
          padding: isRtl
            ? "clamp(108px, 16vh, 132px) 28px max(58px, calc(env(safe-area-inset-bottom, 0px) + 48px))"
            : "clamp(112px, 15.5vh, 136px) 30px max(58px, calc(env(safe-area-inset-bottom, 0px) + 48px))",
        }}
      >
        <div style={{ maxWidth: 320, width: "100%", textAlign: "center" }}>
          <p
            className="nc-eyebrow"
            style={{
              color: fw.accent,
              letterSpacing: isRtl ? "0.1em" : "0.32em",
              marginBottom: 14,
              fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
            }}
          >
            {t("farewellEyebrow")}
          </p>

          {showDua && (
            <p lang="ar" dir="rtl" style={{ fontSize: "clamp(22px, 5.6vw, 26px)", lineHeight: 2.05, color: colors.ink, margin: "0 0 6px", fontFamily: "'Amiri', serif" }}>
              {WEDDING_DUA}
            </p>
          )}

          <Ornament color={fw.accent} />

          <h2
            style={{
              fontSize: isRtl ? "clamp(26px, 7vw, 34px)" : "clamp(30px, 8vw, 38px)",
              lineHeight: isRtl ? 1.55 : 1.18,
              margin: "14px 0 0",
              fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
              fontWeight: 500,
              letterSpacing: isRtl ? 0 : "0.01em",
            }}
          >
            {lead && <span>{lead}</span>}
            <em style={{ color: fw.accent, fontStyle: isRtl ? "normal" : "italic", fontWeight: isRtl ? 700 : 600 }}>{accentPart}</em>
          </h2>

          <div
            aria-hidden
            style={{
              width: 48,
              height: 1,
              margin: isRtl ? "18px auto 16px" : "20px auto 16px",
              background: `linear-gradient(90deg, transparent, ${fw.accent}, transparent)`,
              opacity: 0.85,
            }}
          />

          <p
            style={{
              margin: "0 auto",
              fontSize: isRtl ? 16 : 15,
              lineHeight: isRtl ? 1.9 : 1.65,
              color: colors.inkSoft,
              fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
              fontWeight: isRtl ? 400 : 500,
              fontStyle: isRtl ? "normal" : "italic",
              letterSpacing: isRtl ? 0 : "0.02em",
              maxWidth: 290,
            }}
          >
            {text(config.farewell.body)}
          </p>
        </div>
      </div>
      <ScrollDownHint color={fw.accent} glow={alpha(fw.accent, 45)} />
    </Page>
  );
}

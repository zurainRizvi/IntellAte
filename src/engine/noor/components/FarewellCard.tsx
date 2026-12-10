"use client";

import React from "react";
import { useCard } from "../context";
import { alpha, flowerTone, isWedding } from "../format";
import { Ornament, Page, Panel, ScrollDownHint } from "./shared";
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
        width: "100%",
        padding: "max(72px, calc(env(safe-area-inset-top, 0px) + 64px)) 16px max(60px, calc(env(safe-area-inset-bottom, 0px) + 52px))",
        position: "relative",
        overflow: "hidden",
        color: colors.ink,
      }}
    >
      <Ambient motif={config.look.motif} tone={flowerTone(fw.flower)} amount={12} palette={[fw.accent, fw.accentDeep, fw.flower.secondary]} />

      <Panel dir={isRtl ? "rtl" : "ltr"} lang={locale} border={fw.border}>
        <p className="nc-eyebrow" style={{ color: fw.accent }}>
          {t("farewellEyebrow")}
        </p>

        {showDua && (
          <p lang="ar" dir="rtl" style={{ fontSize: 24, lineHeight: 1.9, color: colors.ink, margin: "14px 0 0", fontFamily: "'Amiri', serif" }}>
            {WEDDING_DUA}
          </p>
        )}

        <Ornament color={fw.accent} />

        <h2 style={{ color: colors.ink }}>
          {lead && <span>{lead}</span>}
          <em style={{ color: fw.accent, fontStyle: isRtl ? "normal" : "var(--nc-em-style, italic)" }}>{accentPart}</em>
        </h2>

        <p className="nc-body" style={{ margin: "14px auto 0", color: colors.inkSoft, maxWidth: 290 }}>
          {text(config.farewell.body)}
        </p>
      </Panel>
      <ScrollDownHint color={fw.accent} glow={alpha(fw.accent, 45)} surface={colors.cardSolid} />
    </Page>
  );
}

"use client";

import React, { useState } from "react";
import type { CardEvent } from "@/engine/schema";
import { useCard } from "../context";
import { alpha, eventTone } from "../format";
import { Ornament, Page, ScrollDownHint } from "./shared";
import { ScheduleBow, TopCanopyArch } from "./botanicals";
import { Ambient } from "./motifs";

export default function EventSchedule({ e }: { e: CardEvent }) {
  const { config, isRtl, locale, t, text } = useCard();
  const look = e.look;
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const ink = look.scheduleInk;
  const inkSoft = look.scheduleInkSoft;
  const accent = look.scheduleAccent;
  const selectedBg = alpha(look.accent, 14);
  const selectedBorder = alpha(accent, 45);
  const railFade = alpha(look.accent, 22);
  const dressCode = text(e.dressCode);

  return (
    <Page
      className={`nc-schedule nc-schedule-${e.kind}`}
      style={{
        background: look.bg,
        borderTop: `1px solid ${look.border}`,
        position: "relative",
        overflow: "visible",
        textAlign: isRtl ? "right" : "left",
        padding: isRtl ? "108px 22px 56px" : "120px 28px 52px",
        color: ink,
      }}
    >
      <TopCanopyArch flower={look.flower} />
      <Ambient motif={config.look.motif} tone={eventTone(e)} amount={14} palette={[look.accent, look.flower.dark, look.flower.secondary]} />
      <ScheduleBow isRtl={isRtl} />

      <div dir={isRtl ? "rtl" : "ltr"} lang={locale} style={{ width: "100%" }}>
        <div style={{ width: "100%", textAlign: "center", marginBottom: isRtl ? 24 : 28, position: "relative", zIndex: 2 }}>
          <p className="nc-eyebrow" style={{ color: accent, letterSpacing: isRtl ? "0.12em" : "0.3em", fontFamily: isRtl ? "var(--nc-rtl)" : undefined }}>
            {t("eventTimeline")}
          </p>
          <h2 style={{ color: ink, margin: "8px 0 14px", fontFamily: isRtl ? "var(--nc-rtl)" : undefined, lineHeight: isRtl ? 1.6 : undefined }}>
            {text(e.name)}
            <em
              style={{
                color: accent,
                fontStyle: isRtl ? "normal" : "italic",
                display: "block",
                fontSize: isRtl ? "0.72em" : "0.65em",
                marginTop: 6,
                lineHeight: isRtl ? 1.7 : undefined,
              }}
            >
              {t("schedule")}
            </em>
          </h2>
          <Ornament color={accent} />
          {dressCode && (
            <p
              style={{
                margin: "4px 0 0",
                fontSize: isRtl ? 13 : 11,
                letterSpacing: isRtl ? "0.02em" : "0.12em",
                color: inkSoft,
                fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                textTransform: isRtl ? "none" : "uppercase",
              }}
            >
              {t("dressCode")} · <span style={{ color: accent, fontWeight: 600 }}>{dressCode}</span>
            </p>
          )}
        </div>

        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 380,
            margin: "0 auto",
            paddingLeft: isRtl ? 8 : 36,
            paddingRight: isRtl ? 36 : 8,
            paddingBottom: 20,
            zIndex: 2,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 12,
              bottom: 40,
              left: isRtl ? "auto" : 10,
              right: isRtl ? 10 : "auto",
              width: 2,
              background: `linear-gradient(180deg, ${accent} 0%, ${railFade} 100%)`,
            }}
          />
          {e.schedule.map((item, idx) => {
            const isSelected = selectedIdx === idx;
            const dotFilled = isSelected || item.filled;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedIdx(isSelected ? null : idx)}
                aria-pressed={isSelected}
                style={{
                  position: "relative",
                  display: "block",
                  width: "100%",
                  marginBottom: idx === e.schedule.length - 1 ? 10 : 18,
                  cursor: "pointer",
                  padding: isRtl ? "12px 14px 14px" : "10px 14px",
                  borderRadius: 14,
                  background: isSelected ? selectedBg : "transparent",
                  border: isSelected ? `1px solid ${selectedBorder}` : "1px solid transparent",
                  transition: "background 0.25s ease, border-color 0.25s ease",
                  font: "inherit",
                  color: "inherit",
                  textAlign: isRtl ? "right" : "left",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 14,
                    left: isRtl ? "auto" : -33,
                    right: isRtl ? -33 : "auto",
                    width: 16,
                    height: 16,
                    borderRadius: "50%",
                    background: dotFilled ? accent : config.look.colors.cardSolid,
                    border: `2px solid ${accent}`,
                    boxShadow: item.filled && !isSelected ? `0 0 0 4px ${alpha(accent, 18)}` : undefined,
                  }}
                />
                <span
                  style={{
                    display: "block",
                    fontSize: isRtl ? 13 : 11,
                    fontWeight: 600,
                    letterSpacing: isRtl ? "0.02em" : "0.14em",
                    color: accent,
                    marginBottom: 4,
                    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                    lineHeight: isRtl ? 1.7 : undefined,
                  }}
                >
                  <bdi>{text(item.time)}</bdi>
                </span>
                <h3
                  style={{
                    margin: "0 0 6px",
                    fontSize: isRtl ? 20 : 24,
                    color: ink,
                    fontFamily: isRtl ? "var(--nc-rtl)" : "var(--nc-display)",
                    lineHeight: isRtl ? 1.7 : 1.2,
                    overflowWrap: "break-word",
                  }}
                >
                  {text(item.title)}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: isRtl ? 14 : 13,
                    color: inkSoft,
                    lineHeight: isRtl ? 1.85 : 1.45,
                    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                    overflowWrap: "break-word",
                  }}
                >
                  {text(item.desc)}
                </p>
              </button>
            );
          })}
        </div>
        <ScrollDownHint placement="afterContent" color={accent} glow={alpha(look.accent, 50)} style={{ marginTop: 4, paddingBottom: 2 }} />
      </div>
    </Page>
  );
}

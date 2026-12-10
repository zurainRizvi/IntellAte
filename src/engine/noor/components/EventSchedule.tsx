"use client";

import React, { useState } from "react";
import type { CardEvent } from "@/engine/schema";
import { useCard } from "../context";
import { alpha, eventTone } from "../format";
import { Ornament, Page, Panel, ScrollDownHint } from "./shared";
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
        padding: "max(72px, calc(env(safe-area-inset-top, 0px) + 64px)) 16px 52px",
        color: ink,
      }}
    >
      <Ambient motif={config.look.motif} tone={eventTone(e)} amount={8} palette={[look.accent, look.flower.dark, look.flower.secondary]} />

      <Panel dir={isRtl ? "rtl" : "ltr"} lang={locale} bg={look.soft} border={look.border} ink={ink} style={{ padding: "28px 18px 12px" }}>
        <div style={{ width: "100%", textAlign: "center", marginBottom: 20 }}>
          <p className="nc-eyebrow" style={{ color: accent }}>
            {t("eventTimeline")}
          </p>
          <h2 style={{ color: ink, margin: "8px 0 2px" }}>{text(e.name)}</h2>
          <p className="nc-lede" style={{ color: accent }}>
            {t("schedule")}
          </p>
          <Ornament color={accent} />
          {dressCode && (
            <p className="nc-caption" style={{ color: inkSoft }}>
              {t("dressCode")} · <span style={{ color: ink, fontWeight: 600 }}>{dressCode}</span>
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
                    background: dotFilled ? accent : look.soft,
                    border: `2px solid ${accent}`,
                    boxShadow: item.filled && !isSelected ? `0 0 0 4px ${alpha(accent, 18)}` : undefined,
                  }}
                />
                <span
                  style={{
                    display: "block",
                    fontSize: isRtl ? 13 : 12,
                    fontWeight: 700,
                    letterSpacing: isRtl ? 0 : "0.08em",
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
                    fontSize: isRtl ? 19 : 21,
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
                    fontSize: isRtl ? 14 : 14,
                    color: inkSoft,
                    lineHeight: isRtl ? 1.85 : 1.5,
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
      </Panel>
      <ScrollDownHint placement="afterContent" color={accent} glow={alpha(look.accent, 50)} style={{ marginTop: 12, paddingBottom: 2 }} />
    </Page>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, Share2 } from "lucide-react";
import { useCard } from "../context";
import { alpha, longDate, shortDate } from "../format";
import { inkOn } from "../legibility";
import { shareViaSheet, whatsappChatUrl, whatsappShareUrl } from "../whatsapp";
import { Ornament } from "./shared";

/** Demo RSVP: stored on this device only. No network. */
export type RsvpSubmission = {
  name: string;
  response: "yes" | "no";
  guests: number;
  events: string[];
  message: string;
  submittedAt: string;
};

export const rsvpStorageKey = (design: string) => `intellate-rsvp:${design}`;

function loadSaved(design: string): RsvpSubmission | null {
  try {
    const raw = window.localStorage.getItem(rsvpStorageKey(design));
    return raw ? (JSON.parse(raw) as RsvpSubmission) : null;
  } catch {
    return null;
  }
}

function save(design: string, data: RsvpSubmission) {
  try {
    window.localStorage.setItem(rsvpStorageKey(design), JSON.stringify(data));
  } catch {
    // private mode / quota: the thank-you state still shows
  }
}

export default function RsvpCard({ contactNumber = "" }: { contactNumber?: string }) {
  const { config, locale, isRtl, t, text, scrollerRef } = useCard();
  const r = config.look.rsvp;
  const { colors } = config.look;
  const sectionRef = useRef<HTMLDivElement>(null);
  const savedScroll = useRef<number | null>(null);
  const resumeTimer = useRef<number | null>(null);
  const pinUntil = useRef(0);
  const focusedInRsvp = useRef(false);
  const [response, setResponse] = useState<"yes" | "no" | null>(null);
  const [guestCount, setGuestCount] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>(() => config.events.map((e) => e.id));
  const [guestName, setGuestName] = useState("");
  const [guestMessage, setGuestMessage] = useState("");
  const [submitted, setSubmitted] = useState<RsvpSubmission | null>(null);

  // Restore a reply saved earlier on this device.
  useEffect(() => {
    const saved = loadSaved(config.design);
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setSubmitted(saved);
  }, [config.design]);

  const setSnapEnabled = (enabled: boolean) => {
    scrollerRef.current?.classList.toggle("is-snap-paused", !enabled);
  };

  const pauseSnapForTyping = () => {
    const main = scrollerRef.current;
    if (!main) return;
    if (resumeTimer.current != null) {
      window.clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
    focusedInRsvp.current = true;
    if (savedScroll.current == null) savedScroll.current = main.scrollTop;
    setSnapEnabled(false);
  };

  const resumeSnapSoon = () => {
    if (resumeTimer.current != null) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => {
      const section = sectionRef.current;
      const active = document.activeElement;
      if (section && (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) && section.contains(active)) return;
      focusedInRsvp.current = false;
      savedScroll.current = null;
      pinUntil.current = 0;
      setSnapEnabled(true);
      resumeTimer.current = null;
    }, 400);
  };

  /** Autofill / keyboard often yank scroll toward the neighbouring page. */
  const correctJump = () => {
    const main = scrollerRef.current;
    if (!main || savedScroll.current == null) return;
    if (Math.abs(main.scrollTop - savedScroll.current) > 2) main.scrollTop = savedScroll.current;
  };

  const pinScroll = (ms = 1400) => {
    pinUntil.current = Date.now() + ms;
    setSnapEnabled(false);
    correctJump();
    requestAnimationFrame(correctJump);
    [16, 50, 120, 280, 600, 1000].forEach((d) => window.setTimeout(correctJump, d));
  };

  useEffect(() => {
    const section = sectionRef.current;
    const main = scrollerRef.current;
    if (!section || !main) return;

    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
      if (savedScroll.current == null) savedScroll.current = main.scrollTop;
      pauseSnapForTyping();
      pinScroll(900);
    };
    const onFocusOut = () => resumeSnapSoon();
    const onAutoFill = (e: AnimationEvent) => {
      if (e.animationName !== "nc-rsvp-autofill-start") return;
      pauseSnapForTyping();
      pinScroll(1600);
    };
    const onScroll = () => {
      if (!focusedInRsvp.current && Date.now() >= pinUntil.current) return;
      if (savedScroll.current != null && main.scrollTop > savedScroll.current + 8) {
        main.scrollTop = savedScroll.current;
        return;
      }
      if (Date.now() < pinUntil.current) correctJump();
    };

    section.addEventListener("focusin", onFocusIn);
    section.addEventListener("focusout", onFocusOut);
    section.addEventListener("animationstart", onAutoFill, true);
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      section.removeEventListener("focusin", onFocusIn);
      section.removeEventListener("focusout", onFocusOut);
      section.removeEventListener("animationstart", onAutoFill, true);
      main.removeEventListener("scroll", onScroll);
      if (resumeTimer.current != null) window.clearTimeout(resumeTimer.current);
      focusedInRsvp.current = false;
      savedScroll.current = null;
      pinUntil.current = 0;
      main.classList.remove("is-snap-paused");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listeners bind once; handlers only touch refs
  }, [scrollerRef]);

  const chooseAttendance = (val: "yes" | "no") => {
    savedScroll.current = null;
    pinUntil.current = 0;
    setSnapEnabled(true);
    setResponse(val);
  };

  const toggleEvent = (id: string) => {
    savedScroll.current = null;
    setSnapEnabled(true);
    if (selectedEvents.includes(id)) {
      if (selectedEvents.length > 1) setSelectedEvents(selectedEvents.filter((e) => e !== id));
    } else {
      setSelectedEvents([...selectedEvents, id]);
    }
  };

  async function handleSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!response || !guestName.trim()) return;
    const guests = Math.min(config.rsvp.maxGuests, Math.max(1, Number.parseInt(guestCount || "1", 10) || 1));
    const payload: RsvpSubmission = {
      name: guestName.trim(),
      response,
      guests: response === "yes" ? guests : 0,
      events: response === "yes" ? selectedEvents : [],
      message: guestMessage.trim(),
      submittedAt: new Date().toISOString(),
    };
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    savedScroll.current = null;
    pinUntil.current = 0;
    setSnapEnabled(true);
    save(config.design, payload);
    setSubmitted(payload);
    try {
      const confetti = (await import("canvas-confetti")).default;
      confetti({ particleCount: 100, spread: 75, origin: { y: 0.65 }, colors: [colors.gold, "#FFF2CE", colors.goldSoft], disableForReducedMotion: true });
    } catch {
      // ignore
    }
  }

  const shareMessage = text(config.share.message);
  const onShare = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (await shareViaSheet(text(config.headline), shareMessage)) e.preventDefault();
  };

  // Text on accent fills uses whichever config ink reads best against both gradient ends.
  const onAccent = inkOn([r.accentSoft, r.accent], [r.ink, colors.cardSolid, colors.ink]);

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px 16px",
    borderRadius: 14,
    border: `1px solid ${r.fieldBorder}`,
    background: r.field,
    color: r.ink,
    textAlign: "center",
    fontSize: 16,
    outline: "none",
    WebkitAppearance: "none",
    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
  };
  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: isRtl ? 13 : 11,
    letterSpacing: isRtl ? 0 : "0.14em",
    textTransform: isRtl ? "none" : "uppercase",
    color: r.accent,
    marginBottom: isRtl ? 4 : 6,
    fontWeight: 600,
    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
    lineHeight: isRtl ? 1.35 : undefined,
    textAlign: "center",
  };
  const eventBtnStyle = (on: boolean, color: string): React.CSSProperties => ({
    padding: "11px 12px",
    borderRadius: 12,
    border: on ? `1.5px solid ${color}` : `1px solid ${r.fieldBorder}`,
    background: on ? alpha(color, 20) : r.field,
    color: r.ink,
    textAlign: "center",
    cursor: "pointer",
    fontSize: 13,
    minHeight: 42,
    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
  });
  const linkBtn: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: "11px 18px",
    borderRadius: 999,
    border: `1px solid ${r.fieldBorder}`,
    background: r.field,
    color: r.ink,
    textDecoration: "none",
    fontSize: isRtl ? 13 : 12,
    fontWeight: 600,
    letterSpacing: isRtl ? 0 : "0.06em",
    minHeight: 44,
    fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
  };

  const events = config.events;
  const pairs = events.length % 2 === 1 ? events.slice(0, -1) : events;
  const last = events.length % 2 === 1 ? events[events.length - 1] : null;
  const canSubmit = Boolean(response && guestName.trim());
  const sub = (s: string) => (
    <span className="nc-lede" style={{ color: r.accent, display: "block", fontSize: 16, marginTop: 6 }}>
      {s}
    </span>
  );

  return (
    <div
      ref={sectionRef}
      className="nc-rsvp nc-rsvp-overlay"
      dir={isRtl ? "rtl" : "ltr"}
      lang={locale}
      style={
        {
          "--nc-rsvp-ink": r.ink,
          "--nc-rsvp-muted": r.muted,
          width: "100%",
          maxWidth: 400,
          maxHeight: "min(92%, 760px)",
          overflowY: "auto",
          overflowX: "hidden",
          WebkitOverflowScrolling: "touch",
          overscrollBehavior: "contain",
          // The configured background is layered on the solid card colour so footage never shows through.
          background: `${r.bg}, ${colors.cardSolid}`,
          border: `1px solid ${r.border}`,
          borderRadius: 22,
          boxShadow: "0 24px 56px rgba(61, 52, 41, 0.22)",
          padding: "28px 20px max(28px, calc(env(safe-area-inset-bottom, 0px) + 18px))",
          color: r.ink,
          textAlign: "center",
          overflowAnchor: "none",
        } as React.CSSProperties
      }
    >
      <div style={{ width: "100%", maxWidth: 360, margin: "0 auto" }}>
        <p className="nc-eyebrow" style={{ color: r.accent }}>
          {t("rsvpEyebrow")}
        </p>
        <h2 style={{ color: r.ink, margin: "8px 0 10px" }}>
          {submitted ? (
            <>
              {t("thankYouTitle")}
              {sub(t("thankYouSubtitle"))}
            </>
          ) : (
            <>
              {t("rsvpTitle")}
              {sub(t("rsvpSubtitle"))}
            </>
          )}
        </h2>
        <Ornament color={r.accent} />

        {!submitted ? (
          <form
            onSubmit={handleSubmit}
            autoComplete="on"
            style={{ width: "100%", margin: "12px auto 0", display: "flex", flexDirection: "column", gap: 12, textAlign: "center", overflowAnchor: "none" }}
          >
            <div>
              <label htmlFor="nc-rsvp-name" style={labelStyle}>
                {t("yourName")} *
              </label>
              <input
                id="nc-rsvp-name"
                name="name"
                autoComplete="name"
                required
                value={guestName}
                onFocus={pauseSnapForTyping}
                onChange={(e) => {
                  const next = e.target.value;
                  const burst = Math.abs(next.length - guestName.length) > 1;
                  pauseSnapForTyping();
                  setGuestName(next);
                  if (burst) pinScroll(1600);
                }}
                placeholder={t("namePlaceholder")}
                style={fieldStyle}
              />
            </div>

            <div role="group" aria-label={t("willYouAttend")}>
              <span style={labelStyle}>{t("willYouAttend")} *</span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {(["yes", "no"] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={response === val}
                    onClick={() => chooseAttendance(val)}
                    style={{
                      padding: "12px 12px",
                      borderRadius: 14,
                      border: response === val ? `1.5px solid ${r.accent}` : `1px solid ${r.fieldBorder}`,
                      background:
                        response === val ? (val === "yes" ? `linear-gradient(135deg, ${r.accentSoft}, ${r.accent})` : "rgba(184,116,116,0.22)") : r.field,
                      color: response === val && val === "yes" ? onAccent : r.ink,
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: "pointer",
                      minHeight: 46,
                      fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
                    }}
                  >
                    {val === "yes" ? t("attend") : t("decline")}
                  </button>
                ))}
              </div>
            </div>

            {response === "yes" && (
              <>
                <div>
                  <label htmlFor="nc-rsvp-guests" style={labelStyle}>
                    {t("guestCount")}
                  </label>
                  <input
                    id="nc-rsvp-guests"
                    type="number"
                    name="guests"
                    inputMode="numeric"
                    min={1}
                    max={config.rsvp.maxGuests}
                    autoComplete="off"
                    value={guestCount}
                    onFocus={pauseSnapForTyping}
                    onChange={(e) => {
                      pauseSnapForTyping();
                      setGuestCount(e.target.value);
                    }}
                    placeholder="1"
                    style={fieldStyle}
                  />
                </div>
                {events.length > 1 && (
                  <div>
                    <span style={{ ...labelStyle, marginBottom: 8 }}>{t("whichEvents")}</span>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, width: "100%" }}>
                      {pairs.length > 0 && (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, width: "100%", maxWidth: 340 }}>
                          {pairs.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              aria-pressed={selectedEvents.includes(ev.id)}
                              onClick={() => toggleEvent(ev.id)}
                              style={eventBtnStyle(selectedEvents.includes(ev.id), ev.look.accent)}
                            >
                              {text(ev.name)} ({shortDate(ev.date, locale)})
                            </button>
                          ))}
                        </div>
                      )}
                      {last && (
                        <button
                          type="button"
                          aria-pressed={selectedEvents.includes(last.id)}
                          onClick={() => toggleEvent(last.id)}
                          style={{ ...eventBtnStyle(selectedEvents.includes(last.id), last.look.accent), width: "100%", maxWidth: 168 }}
                        >
                          {text(last.name)} ({shortDate(last.date, locale)})
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label htmlFor="nc-rsvp-note" style={{ ...labelStyle, marginBottom: isRtl ? 2 : 4 }}>
                {t("note")}
              </label>
              <textarea
                id="nc-rsvp-note"
                name="message"
                autoComplete="off"
                value={guestMessage}
                onFocus={pauseSnapForTyping}
                onChange={(e) => {
                  pauseSnapForTyping();
                  setGuestMessage(e.target.value);
                }}
                rows={1}
                placeholder={t("notePlaceholder")}
                style={{ ...fieldStyle, resize: "none", margin: 0, lineHeight: isRtl ? 1.45 : 1.35, minHeight: 0, padding: "10px 16px" }}
              />
            </div>

            <p style={{ margin: "2px 0 0", color: r.inkSoft, fontSize: 12, lineHeight: 1.5, fontFamily: isRtl ? "var(--nc-rtl)" : undefined }}>
              {t("replyNote")}
              <br />
              <span style={{ color: r.muted }}>
                {t("kindlyReplyBy")} {longDate(config.rsvp.deadline, locale)}
              </span>
            </p>

            <button
              type="submit"
              disabled={!canSubmit}
              style={{
                marginTop: 4,
                marginBottom: 8,
                padding: "14px 20px",
                borderRadius: 999,
                border: "none",
                background: canSubmit ? `linear-gradient(135deg, ${r.accentSoft}, ${r.accent})` : alpha(r.accent, 22),
                color: canSubmit ? onAccent : r.ink,
                fontWeight: 700,
                letterSpacing: isRtl ? 0 : "0.12em",
                cursor: canSubmit ? "pointer" : "not-allowed",
                minHeight: 48,
                boxShadow: "0 8px 22px rgba(61, 52, 41, 0.16)",
                fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
              }}
            >
              {t("confirm")}
            </button>
          </form>
        ) : (
          <div style={{ margin: "14px auto 0", textAlign: "center" }}>
            <p style={{ color: r.inkSoft, fontSize: 15, lineHeight: 1.7, marginTop: 4, fontFamily: isRtl ? "var(--nc-rtl)" : undefined }}>{t("savedBody")}</p>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, marginTop: 14 }}>
              <a href={whatsappShareUrl(shareMessage)} target="_blank" rel="noreferrer" onClick={onShare} style={linkBtn}>
                <Share2 size={15} /> {t("share")}
              </a>
              {contactNumber && (
                <a href={whatsappChatUrl(contactNumber, `${submitted.name}: ${shareMessage}`)} target="_blank" rel="noreferrer" style={linkBtn}>
                  <MessageCircle size={15} /> {t("messageHost")}
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setGuestName(submitted.name);
                setResponse(submitted.response);
                setGuestCount(submitted.response === "yes" ? String(submitted.guests) : "");
                if (submitted.events.length) setSelectedEvents(submitted.events);
                setGuestMessage(submitted.message);
                setSubmitted(null);
              }}
              style={{
                background: "transparent",
                border: "none",
                color: r.accent,
                fontSize: 11,
                letterSpacing: isRtl ? 0 : "0.12em",
                textDecoration: "underline",
                cursor: "pointer",
                marginTop: 16,
                fontFamily: isRtl ? "var(--nc-rtl)" : undefined,
              }}
            >
              {t("editResponse")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { EventDecor } from "./EventDecor";
import type { SingleEventTheme } from "./types";

function useCountdown(targetIso: string) {
  const target = useMemo(() => new Date(targetIso).getTime(), [targetIso]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds, done: diff <= 0 };
}

function FloralDivider({ accent }: { accent: string }) {
  return (
    <svg className="sei-floral" viewBox="0 0 180 36" aria-hidden>
      <path d="M10 18 H70" stroke={accent} strokeWidth="1" opacity="0.55" />
      <path d="M110 18 H170" stroke={accent} strokeWidth="1" opacity="0.55" />
      <circle cx="90" cy="18" r="5" fill={accent} opacity="0.85" />
      <path
        d="M90 18 C 82 8, 74 10, 78 18 C 74 26, 82 28, 90 18 C 98 8, 106 10, 102 18 C 106 26, 98 28, 90 18 Z"
        fill={accent}
        opacity="0.7"
      />
      <path
        d="M78 18 C 70 12, 64 16, 70 20 C 64 24, 70 28, 78 18"
        fill={accent}
        opacity="0.55"
      />
      <path
        d="M102 18 C 110 12, 116 16, 110 20 C 116 24, 110 28, 102 18"
        fill={accent}
        opacity="0.55"
      />
    </svg>
  );
}

export default function SingleEventInvitation({ theme }: { theme: SingleEventTheme }) {
  const [opened, setOpened] = useState(false);
  const [response, setResponse] = useState<"yes" | "no" | null>(null);
  const [name, setName] = useState("");
  const [guests, setGuests] = useState("1");
  const [meal, setMeal] = useState("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [popped, setPopped] = useState<Record<string, boolean>>({});
  const countdown = useCountdown(theme.targetDate);
  const c = theme.colors;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!response || !name.trim()) return;
    setSubmitted(true);
  };

  const onPop = (id: string) => {
    setPopped((prev) => ({ ...prev, [id]: true }));
  };

  const cssVars = {
    "--sei-page": c.page,
    "--sei-page-deep": c.pageDeep,
    "--sei-card": c.card,
    "--sei-ink": c.ink,
    "--sei-ink-soft": c.inkSoft,
    "--sei-muted": c.muted,
    "--sei-accent": c.accent,
    "--sei-accent-soft": c.accentSoft,
    "--sei-wash": c.wash,
    "--sei-curtain": c.curtain,
  } as CSSProperties;

  return (
    <div className="sei-root" style={cssVars}>
      {!opened ? (
        <button type="button" className="sei-gate" onClick={() => setOpened(true)} aria-label={theme.tapHint}>
          <span className="sei-gate-curtain" aria-hidden="true" />
          <span className="sei-gate-bloom" aria-hidden="true" />
          <span className="sei-gate-motif" aria-hidden="true">
            <EventDecor theme={theme} popped={{}} onPop={() => undefined} />
          </span>
          <span className="sei-gate-play" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.5v13l11-6.5L8 5.5z" />
            </svg>
          </span>
          <span className="sei-gate-hint">{theme.tapHint}</span>
          <span className="sei-gate-title">{theme.title}</span>
        </button>
      ) : (
        <main className="sei-main" aria-label={`${theme.title} invitation`}>
          <div className="sei-decor-sticky" aria-hidden={theme.motif !== "balloons"}>
            <EventDecor theme={theme} popped={popped} onPop={onPop} />
          </div>

          <section className="sei-page sei-hero">
            <div className="sei-page-inner">
              <p className="sei-eyebrow">{theme.occasionLabel}</p>
              <h1 className="sei-names">{theme.names}</h1>
              <p className="sei-host">{theme.hostLine}</p>
              <FloralDivider accent={c.accent} />
              <p className="sei-message">{theme.message}</p>
              {theme.motif === "balloons" && (
                <p className="sei-hint-line">Tap a balloon to pop it</p>
              )}
            </div>
          </section>

          <section className="sei-page sei-details">
            <article className="sei-card sei-card-ornate">
              <div className="sei-card-corner sei-card-corner-tl" aria-hidden />
              <div className="sei-card-corner sei-card-corner-tr" aria-hidden />
              <div className="sei-card-corner sei-card-corner-bl" aria-hidden />
              <div className="sei-card-corner sei-card-corner-br" aria-hidden />
              <p className="sei-label">When</p>
              <p className="sei-value">{theme.dateLabel}</p>
              <p className="sei-sub">{theme.timeLabel}</p>
              <FloralDivider accent={c.accentSoft} />
              <p className="sei-label">Where</p>
              <p className="sei-value">{theme.venue}</p>
              <p className="sei-sub">{theme.city}</p>
            </article>
          </section>

          <section className="sei-page sei-countdown" aria-live="polite">
            <div className="sei-page-inner">
              <p className="sei-eyebrow">{theme.countdownLabel}</p>
              {countdown.done ? (
                <p className="sei-names" style={{ fontSize: "clamp(1.6rem, 6vw, 2.2rem)" }}>
                  It&apos;s today
                </p>
              ) : (
                <div className="sei-count-grid">
                  {(
                    [
                      ["Days", countdown.days],
                      ["Hours", countdown.hours],
                      ["Mins", countdown.minutes],
                      ["Secs", countdown.seconds],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="sei-count-cell">
                      <span className="sei-count-num">{String(value).padStart(2, "0")}</span>
                      <span className="sei-count-label">{label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="sei-page sei-rsvp">
            <article className="sei-card sei-card-ornate">
              <div className="sei-card-corner sei-card-corner-tl" aria-hidden />
              <div className="sei-card-corner sei-card-corner-tr" aria-hidden />
              <h2 className="sei-rsvp-title">{theme.rsvpTitle}</h2>
              {submitted ? (
                <div className="sei-thanks">
                  <FloralDivider accent={c.accent} />
                  <p className="sei-message" style={{ marginTop: "0.75rem" }}>
                    Thank you{name.trim() ? `, ${name.trim()}` : ""}. Your reply is noted for this demo
                    {response === "yes" && guests ? ` · party of ${guests}` : ""}.
                  </p>
                </div>
              ) : (
                <form className="sei-form" onSubmit={onSubmit}>
                  <div className="sei-choice" role="group" aria-label="Attendance">
                    <button
                      type="button"
                      className={`sei-choice-btn${response === "yes" ? " is-active" : ""}`}
                      onClick={() => setResponse("yes")}
                    >
                      Joyfully yes
                    </button>
                    <button
                      type="button"
                      className={`sei-choice-btn${response === "no" ? " is-active" : ""}`}
                      onClick={() => setResponse("no")}
                    >
                      With regret, no
                    </button>
                  </div>
                  <label className="sei-field">
                    <span>Your name</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
                  </label>
                  {response === "yes" && (
                    <>
                      <label className="sei-field">
                        <span>Guests in your party</span>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={guests}
                          onChange={(e) => setGuests(e.target.value)}
                          required
                        />
                      </label>
                      <label className="sei-field">
                        <span>Meal preference (optional)</span>
                        <select value={meal} onChange={(e) => setMeal(e.target.value)}>
                          <option value="">No preference</option>
                          <option value="veg">Vegetarian</option>
                          <option value="non-veg">Non-vegetarian</option>
                          <option value="kids">Kids meal</option>
                        </select>
                      </label>
                    </>
                  )}
                  <label className="sei-field">
                    <span>A short note (optional)</span>
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
                  </label>
                  <button type="submit" className="sei-submit" disabled={!response}>
                    Send RSVP
                  </button>
                </form>
              )}
            </article>
          </section>

          <section className="sei-page sei-farewell">
            <div className="sei-page-inner">
              <p className="sei-eyebrow">With warmth</p>
              <FloralDivider accent={c.accent} />
              <p className="sei-farewell-copy">{theme.farewell}</p>
              <p className="sei-host" style={{ marginTop: "1.5rem" }}>
                {theme.names}
              </p>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}

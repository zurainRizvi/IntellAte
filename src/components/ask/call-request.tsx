"use client";

import { useId, useMemo, useState } from "react";
import { CALL_WINDOWS, type CallWindow } from "@/lib/ask/callback";

export type CallDone = { id: string; when: string; how: string };

const TZ = "Asia/Karachi";
/** The hour (0–23) and date (YYYY-MM-DD) right now in Pakistan. */
function pakistanNow() {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(now));
  return { date, hour };
}
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const ENDS: Record<Exclude<CallWindow, "asap">, number> = { morning: 13, afternoon: 17, evening: 21 };

/**
 * Noor's "talk to the studio" card: pick a day and a time window, leave a
 * number, done. The studio confirms the exact time itself, so it's a request,
 * never a booking that nobody has agreed to.
 */
export function CallRequest({
  topic: initialTopic,
  context,
  page,
  done,
  onDone,
}: {
  topic: string;
  context: string[];
  page: string;
  done: CallDone | null;
  onDone: (d: CallDone) => void;
}) {
  const uid = useId();
  const [{ date: today, hour }] = useState(pakistanNow);
  const days = useMemo(() => {
    const list: { value: string; top: string; bottom: string }[] = [{ value: "asap", top: "Soonest", bottom: "Next free" }];
    // Today only while there's still an evening slot left.
    for (let i = hour < 20 ? 0 : 1; list.length < 8; i++) {
      const iso = addDays(today, i);
      const d = new Date(`${iso}T12:00:00Z`);
      list.push({
        value: iso,
        top: i === 0 ? "Today" : i === 1 ? "Tomorrow" : new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(d),
        bottom: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(d),
      });
    }
    return list;
  }, [today, hour]);

  const [step, setStep] = useState<"when" | "you">("when");
  const [day, setDay] = useState("asap");
  const [win, setWin] = useState<CallWindow>("asap");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [channel, setChannel] = useState<"whatsapp" | "call">("whatsapp");
  const [topic, setTopic] = useState(initialTopic);
  const [company, setCompany] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const windowOpen = (w: CallWindow) => w === "asap" || day !== today || hour < ENDS[w] - 1;

  if (done) {
    return (
      <div className="call-card call-done" role="status">
        <span className="call-tick" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="M5 12.5 10 17l9-10" />
          </svg>
        </span>
        <strong>Request received</strong>
        <dl>
          <div>
            <dt>When</dt>
            <dd>{done.when}</dd>
          </div>
          <div>
            <dt>How</dt>
            <dd>{done.how}</dd>
          </div>
          <div>
            <dt>Reference</dt>
            <dd className="call-ref">{done.id}</dd>
          </div>
        </dl>
        <p>A designer will reach out to confirm the time. Nothing is charged, and there&apos;s no obligation.</p>
      </div>
    );
  }

  const submit = async () => {
    setError("");
    if (!name.trim()) return setError("Please tell us your name.");
    if (phone.replace(/\D/g, "").length < 10) return setError("Please add a full WhatsApp or phone number.");
    setSending(true);
    try {
      const res = await fetch("/api/ask/callback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, phone, channel, day, window: day === "asap" ? "asap" : win, topic, context, page, company }),
      });
      const data = (await res.json().catch(() => null)) as ({ ok: true } & CallDone) | { ok: false; error: string } | null;
      if (data?.ok) onDone({ id: data.id, when: data.when, how: data.how });
      else setError(data && !data.ok ? data.error : "That didn't go through. Please try again.");
    } catch {
      setError("You seem to be offline. Please try again.");
    }
    setSending(false);
  };

  return (
    <div className="call-card">
      <div className="call-head">
        <span className="call-step">{step === "when" ? "1 of 2" : "2 of 2"}</span>
        <strong>{step === "when" ? "When suits you?" : "Where can we reach you?"}</strong>
        <span className="call-sub">
          {step === "when" ? "A designer calls you, free and with no obligation. Pakistan time." : "Only the studio sees this. It's never shown or shared."}
        </span>
      </div>

      {step === "when" ? (
        <>
          <div className="call-days" role="radiogroup" aria-label="Day">
            {days.map((d) => (
              <button
                key={d.value}
                type="button"
                role="radio"
                aria-checked={day === d.value}
                className="call-day"
                onClick={() => {
                  setDay(d.value);
                  if (d.value === "asap") setWin("asap");
                  else if (win === "asap" || !(d.value !== today || hour < ENDS[win as Exclude<CallWindow, "asap">] - 1)) {
                    setWin(d.value !== today || hour < 12 ? "morning" : hour < 16 ? "afternoon" : "evening");
                  }
                }}
              >
                <span>{d.top}</span>
                <small>{d.bottom}</small>
              </button>
            ))}
          </div>
          {day !== "asap" && (
            <div className="call-windows" role="radiogroup" aria-label="Time">
              {(["morning", "afternoon", "evening"] as const).map((w) => (
                <button key={w} type="button" role="radio" aria-checked={win === w} disabled={!windowOpen(w)} className="call-window" onClick={() => setWin(w)}>
                  <span>{CALL_WINDOWS[w].short}</span>
                  <small>{CALL_WINDOWS[w].long.split(", ")[1]}</small>
                </button>
              ))}
            </div>
          )}
          <button type="button" className="call-primary" onClick={() => setStep("you")}>
            Continue
          </button>
        </>
      ) : (
        <form
          className="call-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label htmlFor={`${uid}-name`}>Your name</label>
          <input id={`${uid}-name`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required />
          <label htmlFor={`${uid}-phone`}>WhatsApp or phone</label>
          <input
            id={`${uid}-phone`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="03xx xxxxxxx"
            maxLength={40}
            required
          />
          <div className="call-channel" role="radiogroup" aria-label="How should we reach you?">
            {(
              [
                ["whatsapp", "WhatsApp"],
                ["call", "Phone call"],
              ] as const
            ).map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={channel === v} onClick={() => setChannel(v)}>
                {label}
              </button>
            ))}
          </div>
          <label htmlFor={`${uid}-topic`}>What would you like to talk about? (optional)</label>
          <textarea id={`${uid}-topic`} value={topic} onChange={(e) => setTopic(e.target.value)} rows={2} maxLength={300} />
          {/* Honeypot for bots; hidden from people and screen readers. */}
          <input className="call-hp" tabIndex={-1} aria-hidden="true" autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
          {error && (
            <p className="call-error" role="alert">
              {error}
            </p>
          )}
          <div className="call-actions">
            <button type="button" className="call-back" onClick={() => setStep("when")}>
              Back
            </button>
            <button type="submit" className="call-primary" disabled={sending}>
              {sending ? "Sending…" : "Request my call"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

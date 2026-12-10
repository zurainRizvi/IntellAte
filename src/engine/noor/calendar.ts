import type { CardConfig, CardEvent } from "@/engine/schema";
import { tx } from "@/engine/schema";

type Clock = { h: number; m: number };

/** Reads "6:00 – 10:00 PM", "7 PM - 11 PM" or "18:00–22:00". Falls back to 6–10 PM. */
export function parseTimeRange(time: string): { start: Clock; end: Clock } {
  const re = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:[–—-]|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i;
  const m = time.match(re);
  if (!m) {
    const single = time.match(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i);
    if (single) {
      const start = to24(Number(single[1]), Number(single[2] ?? 0), single[3] ?? "pm");
      return { start, end: { h: Math.min(23, start.h + 3), m: start.m } };
    }
    return { start: { h: 18, m: 0 }, end: { h: 22, m: 0 } };
  }
  const endMer = m[6];
  const startMer = m[3] ?? endMer;
  const start = to24(Number(m[1]), Number(m[2] ?? 0), startMer);
  const end = to24(Number(m[4]), Number(m[5] ?? 0), endMer);
  return { start, end };
}

function to24(h: number, m: number, meridiem?: string): Clock {
  if (!meridiem) return { h, m };
  const pm = meridiem.toLowerCase() === "pm";
  if (h === 12) return { h: pm ? 12 : 0, m };
  return { h: pm ? h + 12 : h, m };
}

/** "+05:00" from the countdown target, so events use the card's own time zone. */
function zoneOffset(config: CardConfig): string {
  const m = config.countdownTarget.match(/([+-]\d{2}:\d{2}|Z)$/);
  return m ? m[1] : "Z";
}

function icsUtc(date: string, clock: Clock, offset: string, addDay = false): string {
  const hh = String(clock.h).padStart(2, "0");
  const mm = String(clock.m).padStart(2, "0");
  const d = new Date(`${date}T${hh}:${mm}:00${offset}`);
  if (addDay) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeIcs(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function buildEventIcs(config: CardConfig, e: CardEvent): string {
  const { start, end } = parseTimeRange(e.time);
  const offset = zoneOffset(config);
  const overnight = end.h * 60 + end.m <= start.h * 60 + start.m;
  const names = [tx(config.people.primary, "en"), tx(config.people.secondary, "en")].filter(Boolean).join(" & ");
  const summary = `${tx(e.name, "en")} — ${names}`;
  const location = [e.venue, e.address, e.city].filter(Boolean).join(", ");
  const description = [tx(e.subtitle, "en"), tx(e.message, "en"), location].filter(Boolean).join("\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//IntellAte//Invitation//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.id}-${e.date}@${config.design}.intellate`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsUtc(e.date, start, offset)}`,
    `DTEND:${icsUtc(e.date, end, offset, overnight)}`,
    `SUMMARY:${escapeIcs(summary)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `LOCATION:${escapeIcs(location)}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:Reminder: ${escapeIcs(summary)} tomorrow`,
    "END:VALARM",
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:Reminder: ${escapeIcs(summary)} in 2 hours`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/** Opens/downloads an .ics so iOS & Android offer the native calendar app. */
export function addEventToCalendar(config: CardConfig, e: CardEvent) {
  const ics = buildEventIcs(config, e);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent);
  if (isIOS) {
    window.location.href = url;
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${config.design}-${e.id}.ics`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function mapsUrl(e: CardEvent): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.mapQuery)}`;
}

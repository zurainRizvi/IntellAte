import type { EventKind } from "@/engine/schema";
import { directions, moods, namedColours, occasions, type Direction, type Mood, type Occasion } from "./catalog";
import { hexToOklch, hueDistance } from "./color";
import { addDays, applyWording, initialsOf, isoDate, newEvent, starterRecipe, type Recipe } from "./recipe";
import type { Tone } from "./wording";

/**
 * Rule-based reading of what a visitor typed. No network, no model: keyword
 * tables and a few patterns. Each parser returns null when unsure, so the
 * assistant asks rather than guesses.
 */

const OCCASION_WORDS: [RegExp, Occasion][] = [
  [/\b(shaadi|shadi|wedding|marriage|barat|baraat|walima|waleema|rukhsati)\b/i, "wedding"],
  [/\bnikk?ah\b/i, "nikah"],
  [/\b(mehndi|mehendi|mayun|mayoon|henna)\b/i, "mehndi"],
  [/\bdholki|dholak\b/i, "dholki"],
  [/\b(engagement|engaged|mangni|mangni|ring ceremony|baat pakki)\b/i, "engagement"],
  [/\b(aqiqah|aqeeqa|aqiqa|baby|newborn|born|son|daughter)\b/i, "aqiqah"],
  [/\b(birthday|bday|b-day|turns?|turning|salgirah)\b/i, "birthday"],
  [/\b(anniversary|years together|silver jubilee|golden jubilee)\b/i, "anniversary"],
  [/\b(opening|launch|inauguration|handover|gala|corporate|company|business|office|showroom|conference|dinner for our clients)\b/i, "corporate"],
];

export function parseOccasion(s: string): Occasion | null {
  // A sentence with mehndi + baraat/walima is a full wedding.
  const hits = OCCASION_WORDS.filter(([re]) => re.test(s)).map(([, o]) => o);
  if (hits.includes("wedding")) return "wedding";
  if (hits.includes("nikah")) return "nikah";
  return hits[0] ?? null;
}

const KIND_WORDS: [RegExp, EventKind][] = [
  [/\b(mehndi|mehendi|mayun|mayoon|henna)\b/i, "mehndi"],
  [/\b(barat|baraat|rukhsati)\b/i, "baraat"],
  [/\b(walima|waleema|valima)\b/i, "waleema"],
  [/\bnikk?ah\b/i, "nikah"],
  [/\bdholki\b/i, "dholki"],
  [/\b(engagement|mangni)\b/i, "engagement"],
  [/\b(aqiqah|aqeeqa|aqiqa)\b/i, "aqiqah"],
  [/\b(birthday|bday)\b/i, "birthday"],
  [/\banniversary\b/i, "anniversary"],
  [/\b(opening|launch|inauguration)\b/i, "opening"],
  [/\bhandover\b/i, "handover"],
  [/\bgala\b/i, "gala"],
];
export function parseKind(s: string): EventKind | null {
  return KIND_WORDS.find(([re]) => re.test(s))?.[1] ?? null;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const monthIndex = (m: string) => MONTHS.indexOf(m.slice(0, 3).toLowerCase());

/** Every date in the text, in order (ISO). Year defaults to the next occurrence. */
export function parseDates(s: string, today = new Date()): string[] {
  const found: { at: number; iso: string }[] = [];
  const add = (at: number, y: number | null, m: number, d: number) => {
    if (m < 0 || m > 11 || d < 1 || d > 31) return;
    let year = y ?? today.getFullYear();
    let date = new Date(year, m, d, 12);
    if (!y && date < today) date = new Date(++year, m, d, 12);
    if (date.getMonth() !== m) return;
    found.push({ at, iso: isoDate(date) });
  };
  for (const x of s.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(x.index!, +x[1], +x[2] - 1, +x[3]);
  for (const x of s.matchAll(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})\b/g)) add(x.index!, +x[3] < 100 ? 2000 + +x[3] : +x[3], +x[2] - 1, +x[1]);
  const mon = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  for (const x of s.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+${mon}\\b,?(?:\\s+(\\d{4}))?`, "gi")))
    add(x.index!, x[3] ? +x[3] : null, monthIndex(x[2]), +x[1]);
  for (const x of s.matchAll(new RegExp(`\\b${mon}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b,?(?:\\s+(\\d{4}))?`, "gi")))
    if (!found.some((f) => Math.abs(f.at - x.index!) < 4)) add(x.index!, x[3] ? +x[3] : null, monthIndex(x[1]), +x[2]);
  return found.sort((a, b) => a.at - b.at).map((f) => f.iso).filter((v, i, a) => a.indexOf(v) === i);
}

export function parseTime(s: string): string | null {
  const m = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(s);
  if (!m) {
    if (/after (jumu'?ah|juma)/i.test(s)) return "2:30 PM";
    if (/\b(lunch|afternoon)\b/i.test(s)) return "1:00 PM";
    if (/\b(morning|brunch)\b/i.test(s)) return "11:00 AM";
    return null;
  }
  return `${Number(m[1])}:${m[2] ?? "00"} ${m[3].toUpperCase()}`;
}

const CITIES = [
  "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Hyderabad", "Sialkot",
  "Gujranwala", "Bahawalpur", "Sargodha", "Sukkur", "Abbottabad", "Mardan", "Gujrat", "Sahiwal", "Murree", "Dubai",
  "Abu Dhabi", "Sharjah", "Doha", "Riyadh", "Jeddah", "London", "Manchester", "Birmingham", "Toronto", "New York", "Houston", "Chicago",
];
export function parseCity(s: string): string | null {
  return CITIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(s)) ?? null;
}

const VENUE_SUFFIX =
  "Hall|Halls|Banquet|Banquets|Marquee|Marquees|Garden|Gardens|Lawn|Lawns|Hotel|Club|Courtyard|House|Farm|Farmhouse|Centre|Center|Restaurant|Rooftop|Terrace|Palace|Pavilion|Grounds|Arena|Auditorium|Lounge|Cafe|Café|Inn|Resort|Masjid|Mosque|Studio|Gallery|Mall|Plaza|Manor|Villa|Residence|Haveli|Gymkhana";
const NOT_VENUE = /^(Jumu'?ah|Maghrib|Isha|Asr|Zuhr|Fajr|Noon|Midnight|Sunset|Home|Our|My|The|Night|Mehndi|Baraat|Barat|Walima|Waleema|Nikah|Dholki)$/i;

/** A venue name: "at Pearl Garden Hall", "venue: The Orchard", or a capitalised phrase ending in Hall, Marquee, Hotel… */
export function parseVenue(s: string): string | null {
  const clean = (v: string) => {
    let words = v.trim().split(/\s+/);
    while (words.length && (parseCity(words[words.length - 1]) || /^(on|in|at|for|from|and)$/i.test(words[words.length - 1]))) words = words.slice(0, -1);
    const out = words.join(" ").replace(/^the\s+/i, "");
    if (!out || NOT_VENUE.test(out) || /^(January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/i.test(out)) return null;
    if (parseCity(out)?.toLowerCase() === out.toLowerCase()) return null;
    return out.slice(0, 120);
  };
  const cap = "(?:\\p{Lu}[\\p{L}'&.-]*|of|the|e|ul)";
  const explicit = new RegExp(`\\b(?:[Vv]enue(?:\\s+is)?:?|[Hh]eld at|[Ll]ocation:?|at)\\s+(?:the\\s+)?(\\p{Lu}[\\p{L}'&.-]*(?:\\s+${cap}){0,5})`, "gu");
  for (const m of s.matchAll(explicit)) {
    const v = clean(m[1]);
    if (v && (/^(venue|held at|location)/i.test(m[0]) || new RegExp(`\\b(${VENUE_SUFFIX})\\b`, "i").test(v) || v.split(" ").length >= 2)) return v;
  }
  const suffixed = new RegExp(`((?:\\p{Lu}[\\p{L}'&.-]*\\s+){0,4}(?:${VENUE_SUFFIX}))\\b`, "u").exec(s);
  return suffixed ? clean(suffixed[1]) : null;
}

const STOP = new Set([
  "A", "An", "The", "And", "For", "Of", "In", "On", "At", "With", "Our", "My", "We", "I", "Me", "Make", "Please", "Mehndi", "Baraat", "Barat", "Walima", "Waleema",
  "Nikah", "Wedding", "Shaadi", "Dholki", "Engagement", "Aqiqah", "Birthday", "Anniversary", "Grand", "Opening", "Gala", "Handover", "Baby", "Son", "Daughter",
  ...MONTHS.map((m) => m[0].toUpperCase() + m.slice(1)), "January", "February", "March", "April", "June", "July", "August", "September", "October", "November", "December",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Jumu'ah", "Jumuah", "Urdu", "English", "Pakistan",
]);
const isName = (w: string) => /^\p{Lu}[\p{L}'-]{1,20}$/u.test(w) && !STOP.has(w) && !CITIES.some((c) => c.split(" ")[0] === w);

/** Names: "X and Y", "X & Y", "X weds Y", "for X", "X's", "X turns". */
export function parseNames(s: string, occasion: Occasion | null): { a: string; b?: string } | null {
  const pair = /\b(\p{Lu}[\p{L}'-]+)\s*(?:&|and|weds|\+|aur)\s*(\p{Lu}[\p{L}'-]+)/u.exec(s);
  if (pair && isName(pair[1]) && isName(pair[2])) return { a: pair[1], b: pair[2] };
  if (occasion === "corporate") {
    const co = /\bfor\s+((?:\p{Lu}[\p{L}&'-]*\s?){1,4})/u.exec(s);
    if (co) return { a: co[1].trim() };
  }
  const single =
    /\b(?:for|of|named|called|baby|son|daughter)\s+(\p{Lu}[\p{L}'-]+)/u.exec(s) ?? /\b(\p{Lu}[\p{L}'-]+)(?:'s|\s+turns|\s+turning)\b/u.exec(s);
  if (single && isName(single[1])) return { a: single[1] };
  return null;
}

/** Colours mentioned, as hex, in order. */
export function parseColours(s: string): string[] {
  const out: { at: number; hex: string }[] = [];
  const lower = s.toLowerCase();
  const names = Object.keys(namedColours).sort((a, b) => b.length - a.length);
  const taken: [number, number][] = [];
  for (const n of names) {
    let i = lower.indexOf(n);
    while (i >= 0) {
      const before = lower[i - 1];
      const after = lower[i + n.length];
      const word = (!before || !/[a-z]/.test(before)) && (!after || !/[a-z]/.test(after));
      if (word && !taken.some(([a, b]) => i < b && i + n.length > a)) {
        out.push({ at: i, hex: namedColours[n] });
        taken.push([i, i + n.length]);
      }
      i = lower.indexOf(n, i + 1);
    }
  }
  for (const m of s.matchAll(/#[0-9a-f]{6}\b/gi)) out.push({ at: m.index!, hex: m[0].toUpperCase() });
  return out.sort((a, b) => a.at - b.at).map((o) => o.hex);
}

const MOOD_WORDS: [RegExp, Mood][] = [
  [/\b(elegant|classy|graceful|sophisticated|luxur)/i, "elegant"],
  [/\b(traditional|desi|cultural|classic)\b/i, "traditional"],
  [/\b(royal|regal|grand|mughal|majestic)\b/i, "royal"],
  [/\b(dreamy|starry|magical|night sky|celestial)\b/i, "dreamy"],
  [/\b(fun|playful|cute|quirky|cheerful|happy)\b/i, "playful"],
  [/\b(bold|loud|vibrant|neon|bright|striking)\b/i, "bold"],
  [/\b(modern|contemporary|sleek|clean)\b/i, "modern"],
  [/\b(calm|serene|peaceful|soft|gentle|quiet|subtle)\b/i, "calm"],
  [/\b(romantic|love|lovely)\b/i, "romantic"],
  [/\b(minimal|simple|understated|plain)\b/i, "minimal"],
  [/\b(festive|party|celebrat|colou?rful|dance)/i, "festive"],
  [/\b(corporate|professional|business|formal)\b/i, "corporate"],
  [/\b(spiritual|religious|islamic|sacred|du'?a|jumu'?ah)\b/i, "spiritual"],
  [/\b(warm|cosy|cozy|homely|intimate)\b/i, "warm"],
];
export function parseMoods(s: string): Mood[] {
  return MOOD_WORDS.filter(([re]) => re.test(s)).map(([, m]) => m);
}

export function parseTone(s: string): Tone | null {
  if (/\b(formal|respectful|traditional wording|proper)\b/i.test(s)) return "formal";
  if (/\b(fun|playful|funny|casual|cheeky|witty)\b/i.test(s)) return "playful";
  if (/\b(warm|heartfelt|sweet|emotional)\b/i.test(s)) return "warm";
  return null;
}

/** Rank the 15 directions for an occasion, moods and colours. */
export function rankDirections(occasion: Occasion, wantMoods: Mood[], colours: string[], wantDark?: boolean): Direction[] {
  const hue = colours[0] ? hexToOklch(colours[0])?.h : undefined;
  const score = (d: Direction) => {
    let s = 0;
    const occIdx = d.occasions.indexOf(occasion);
    s += occIdx === 0 ? 6 : occIdx > 0 ? 4 : 0;
    s += wantMoods.filter((m) => d.moods.includes(m)).length * 2.5;
    if (hue !== undefined) s += Math.max(0, 2 - hueDistance(hue, d.hue) / 45);
    if (wantDark !== undefined) s += (d.tone === "dark") === wantDark ? 1.5 : 0;
    return s;
  };
  return [...directions].sort((a, b) => score(b) - score(a));
}

export const darkWanted = (s: string): boolean | undefined =>
  /\b(dark|night|midnight|black|moody|navy)\b/i.test(s) ? true : /\b(light|bright|pastel|white|ivory|cream|airy)\b/i.test(s) ? false : undefined;

export type Understanding = { recipe: Recipe; understood: string[]; missing: string[]; ranked: Direction[] };

/** Turn a sentence into a full recipe plus a note of what was understood. */
export function recipeFromSentence(s: string, today = new Date()): Understanding {
  const occasion = parseOccasion(s) ?? "wedding";
  const understood: string[] = [];
  const missing: string[] = [];
  if (parseOccasion(s)) {
    const label = occasions.find((o) => o.id === occasion)!.label.toLowerCase();
    understood.push(`${/^[aeiou]/.test(label) ? "an" : "a"} ${label}`);
  }
  else missing.push("the occasion");

  let r = starterRecipe(occasion, today);
  const names = parseNames(s, occasion);
  if (names) {
    r = {
      ...r,
      people: { primary: { en: names.a }, secondary: names.b ? { en: names.b } : undefined, initials: initialsOf(names.a, names.b) },
    };
    understood.push(names.b ? `${names.a} & ${names.b}` : names.a);
  } else missing.push("names");

  const city = parseCity(s);
  if (city) {
    r = { ...r, city, events: r.events.map((e) => ({ ...e, city, mapQuery: city })) };
    understood.push(city);
  } else missing.push("city");

  const dates = parseDates(s, today);
  if (dates.length) {
    // Several dates → one event per date, kinds from the words near each date (or the occasion's defaults).
    const kinds = occasions.find((o) => o.id === occasion)!.kinds;
    const chunks = s.split(/[,;]|\band\b/i);
    const datedKinds = chunks.map((c) => (parseDates(c, today).length ? parseKind(c) : null)).filter(Boolean) as EventKind[];
    const n = Math.max(dates.length, 1);
    const events = dates.slice(0, 6).map((d, i) => {
      const kind = datedKinds[i] ?? kinds[i] ?? kinds[kinds.length - 1];
      const prev = r.events[i];
      return prev && prev.kind === kind ? { ...prev, date: d, id: `${kind}-${i + 1}` } : newEvent(kind, d, r.city, i);
    });
    // A single date for a multi-day wedding → consecutive days.
    const filled = n === 1 && kinds.length > 1 ? kinds.map((k, i) => (i === 0 ? events[0] : newEvent(k, addDays(dates[0], i), r.city, i))) : events;
    r = { ...r, events: filled, rsvp: { ...r.rsvp, deadline: addDays(filled[0].date, -10) } };
    understood.push(dates.length > 1 ? `${dates.length} dates` : new Date(`${dates[0]}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
  } else missing.push("the date");

  const time = parseTime(s);
  if (time) {
    r = { ...r, events: r.events.map((e, i) => (i === 0 ? { ...e, time } : e)) };
    understood.push(time);
  }

  const venue = parseVenue(s);
  if (venue) {
    r = { ...r, events: r.events.map((e, i) => (i === 0 ? { ...e, venue } : e)) };
    understood.push(venue);
  } else missing.push("the venue");

  const tone = parseTone(s) ?? "warm";
  r = applyWording({ ...r, tone }, tone);
  // "turning 30", "30th birthday", "25th anniversary" → the number goes into the invitation line.
  const age = /\bturning\s+(\d{1,3})\b|\b(\d{1,3})(?:st|nd|rd|th)\s+(?:birthday|anniversary)\b/i.exec(s);
  const n = age ? Number(age[1] ?? age[2]) : 0;
  if (n > 0 && n < 150 && (occasion === "birthday" || occasion === "anniversary")) {
    const word = occasion === "birthday" ? "birthday" : "anniversary";
    const ord = `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
    const withAge = (t: { en: string; ur?: string }) => (new RegExp(`\\b${word}\\b`, "i").test(t.en) && !/\d/.test(t.en) ? { ...t, en: t.en.replace(new RegExp(`\\b${word}\\b`, "i"), `${ord} ${word}`) } : t);
    const line = r.host.subline ? withAge(r.host.subline) : undefined;
    r = line && line !== r.host.subline ? { ...r, host: { ...r.host, subline: line } } : { ...r, headline: withAge(r.headline) };
    understood.push(`${ord} ${word}`);
  }
  if (/\burdu\b/i.test(s)) r = { ...r, locale: { default: /urdu first|in urdu/i.test(s) ? "ur" : "en", bilingual: true } };
  if (/\bno music\b/i.test(s)) r = { ...r, music: "off" };

  const m = parseMoods(s);
  const colours = parseColours(s);
  const dark = darkWanted(s);
  const ranked = rankDirections(occasion, m, colours, dark);
  r = { ...r, base: ranked[0].slug };
  if (colours.length) {
    const mode = dark ?? (hexToOklch(colours[0])!.l < 0.35 ? true : false) ? "dark" : "light";
    r = { ...r, palette: { kind: "custom", color: colours[0], mode } };
    understood.push(`${colours.length > 1 ? "colours" : "colour"} ${colours.map((c) => Object.entries(namedColours).find(([, v]) => v === c)?.[0] ?? c).join(" & ")}`);
  }
  if (m.length) understood.push(m.join(", "));
  return { recipe: r, understood, missing, ranked };
}

export { moods };

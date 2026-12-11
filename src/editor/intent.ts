import type { EventKind } from "@/engine/schema";
import { directions, moods, namedColours, occasions, type Direction, type Mood, type Occasion } from "./catalog";
import { hexToOklch, hueDistance, oklchToHex } from "./color";
import { addDays, applyWording, initialsOf, isoDate, newEvent, starterRecipe, type Recipe } from "./recipe";
import type { Tone } from "./wording";
import { knownNames } from "./names";

/**
 * Rule-based reading of what a visitor typed. No network, no model: keyword
 * tables and a few patterns. Each parser returns null when unsure, so the
 * assistant asks rather than guesses.
 */

const OCCASION_WORDS: [RegExp, Occasion][] = [
  [/\b(shaadi|shadi|wedding|marriage|barat|baraat|walima|walimah|waleema|rukhsati)\b/i, "wedding"],
  [/\bnikk?ah\b/i, "nikah"],
  [/\b(mehndi|mehendi|mayun|mayoon|henna)\b/i, "mehndi"],
  [/\bdholki|dholak\b/i, "dholki"],
  [/\b(engagement|engaged|mangni|mangni|ring ceremony|baat pakki)\b/i, "engagement"],
  [/\b(aqiqah|aqeeqa|aqiqa|baby|newborn|born|son|daughter)\b/i, "aqiqah"],
  [/\b(birthday|bday|b-day|turns?|turning|salgirah)\b/i, "birthday"],
  [/\b(anniversary|years together|silver jubilee|golden jubilee)\b/i, "anniversary"],
  [/\b(opening|launch|inauguration|handover|gala|corporate|company|business|office|showroom|conference|dinner for our clients|annual dinner|annual gala|client|clients|textiles|ltd|pvt|limited|industries|staff dinner|product launch|seminar)\b/i, "corporate"],
];

export function parseOccasion(s: string): Occasion | null {
  // A sentence with mehndi + baraat/walima is a full wedding.
  const hits = OCCASION_WORDS.filter(([re]) => re.test(s)).map(([, o]) => o);
  if (hits.includes("wedding")) return "wedding";
  if (hits.includes("nikah")) return "nikah";
  // "my son is turning 5": a birthday, not an aqiqah.
  if (hits.includes("birthday") && /\b(birthday|bday|b-day|turning|turns \d|salgirah|years old)\b/i.test(s)) return "birthday";
  return hits[0] ?? null;
}

const KIND_WORDS: [RegExp, EventKind][] = [
  [/\b(mehndi|mehendi|mayun|mayoon|henna)\b/i, "mehndi"],
  [/\b(barat|baraat|rukhsati|rukhsti)\b/i, "baraat"],
  [/\b(walima|walimah|waleema|waleemah|valima|reception)\b/i, "waleema"],
  [/\bnikk?ah\b/i, "nikah"],
  [/\bdholki\b/i, "dholki"],
  [/\b(engagement|mangni)\b/i, "engagement"],
  [/\b(aqiqah|aqeeqa|aqiqa)\b/i, "aqiqah"],
  [/\b(birthday|bday)\b/i, "birthday"],
  [/\banniversary\b/i, "anniversary"],
  [/\b(grand opening|opening ceremony|launch|inauguration)\b/i, "opening"],
  [/\bhandover\b/i, "handover"],
  [/\bgala\b/i, "gala"],
];
/** The event the text names first ("add nikah before baraat" → nikah). */
export function parseKind(s: string): EventKind | null {
  let best: { at: number; k: EventKind } | null = null;
  for (const [re, k] of KIND_WORDS) {
    const m = re.exec(s);
    if (m && (!best || m.index < best.at)) best = { at: m.index, k };
  }
  return best?.k ?? null;
}
/** Every event named in the text, in order. */
export function parseKinds(s: string): EventKind[] {
  const found: { at: number; k: EventKind }[] = [];
  for (const [re, k] of KIND_WORDS) {
    const m = new RegExp(re.source, "gi").exec(s);
    if (m) found.push({ at: m.index, k });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.k);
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
  for (const x of s.matchAll(/\b(\d{1,2})([/.-])(\d{1,2})\2(\d{2,4})\b/g)) add(x.index!, +x[4] < 100 ? 2000 + +x[4] : +x[4], +x[3] - 1, +x[1]);
  // "16/10" (day/month, no year); not a time like 7.30.
  for (const x of s.matchAll(/(?<![\d/.:])(\d{1,2})\/(\d{1,2})(?![\d/.])/g)) add(x.index!, null, +x[2] - 1, +x[1]);
  const mon = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  for (const x of s.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+${mon}\\b,?(?:\\s+(\\d{4}))?`, "gi")))
    add(x.index!, x[3] ? +x[3] : null, monthIndex(x[2]), +x[1]);
  for (const x of s.matchAll(new RegExp(`\\b${mon}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b,?(?:\\s+(\\d{4}))?`, "gi")))
    if (!found.some((f) => Math.abs(f.at - x.index!) < 4)) add(x.index!, x[3] ? +x[3] : null, monthIndex(x[1]), +x[2]);
  // Relative days: "tomorrow" / "kal", "day after tomorrow" / "parson", "next friday", "15th of next month".
  const shifted = (days: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, 12);
  const put = (at: number, d: Date) => found.push({ at, iso: isoDate(d) });
  for (const x of s.matchAll(/\bday after tomorrow\b/gi)) put(x.index!, shifted(2));
  for (const x of s.matchAll(/\b(tomorrow|kal)\b/gi)) if (!/after\s+$/i.test(s.slice(0, x.index!))) put(x.index!, shifted(1));
  for (const x of s.matchAll(/\b(today|tonight)\b/gi)) put(x.index!, shifted(0));
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  for (const x of s.matchAll(/\b(?:next|this|coming|agle|agla)\s+(sun|mon|tues|wednes|thurs|fri|satur)day\b/gi)) {
    const want = DAYS.findIndex((d) => d.startsWith(x[1].toLowerCase()));
    let k = (want - today.getDay() + 7) % 7 || 7;
    if (/^next/i.test(x[0]) && k < 2) k += 7;
    put(x.index!, shifted(k));
  }
  for (const x of s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(?:next|agle|agla)\s+(?:month|mahine|maheene)\b|\b(?:next|agle|agla)\s+(?:month|mahine|maheene)(?:\s+(?:on\s+)?(?:the\s+)?)?(\d{1,2})(?:st|nd|rd|th)?\b/gi)) {
    const d = new Date(today.getFullYear(), today.getMonth() + 1, Number(x[1] ?? x[2]), 12);
    if (d.getDate() === Number(x[1] ?? x[2])) put(x.index!, d);
  }
  // "mehndi on the 25th of february, baraat on the 27th": a bare day takes the month before it.
  for (const x of s.matchAll(new RegExp(`\\bthe\\s+(\\d{1,2})(?:st|nd|rd|th)\\b(?!\\s+(?:of\\s+)?${mon}\\b)`, "gi"))) {
    if (found.some((f) => Math.abs(f.at - x.index!) < 6)) continue;
    const before = found.filter((f) => f.at < x.index!).sort((a, b) => b.at - a.at)[0];
    if (before) {
      const [y, m] = before.iso.split("-").map(Number);
      add(x.index!, y, m - 1, +x[1]);
    }
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.iso).filter((v, i, a) => a.indexOf(v) === i);
}

const CLOCK: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };

export function parseTime(s: string): string | null {
  // "4-7pm", "11 to 2 pm": the start time, in the same half of the day unless it runs past noon.
  const range = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:-|–|to|till|until)\s*(\d{1,2})(?:[:.]\d{2})?\s*(am|pm)\b/i.exec(s);
  if (range && Number(range[1]) >= 1 && Number(range[1]) <= 12) {
    const [h1, h2] = [Number(range[1]), Number(range[3])];
    const end = range[4].toUpperCase();
    const mer = end === "PM" && h1 > h2 && h1 !== 12 ? "AM" : end;
    return `${h1}:${range[2] ?? "00"} ${mer}`;
  }
  // "half seven in the evening", "quarter past eight", "quarter to nine".
  const said = /\b(half(?: past)?|quarter past|quarter to)\s+(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})\b/i.exec(s);
  if (said) {
    let h = CLOCK[said[2].toLowerCase()] ?? Number(said[2]);
    let min = /^half/i.test(said[1]) ? 30 : /past/i.test(said[1]) ? 15 : 45;
    if (/to$/i.test(said[1])) h = h === 1 ? 12 : h - 1;
    if (h >= 1 && h <= 12) {
      const am = /\b(morning|am|a\.m\.)\b/i.test(s) || (h >= 10 && h <= 11 && !/\b(evening|night|pm)\b/i.test(s));
      return `${h}:${String(min).padStart(2, "0")} ${am ? "AM" : "PM"}`;
    }
    min = 0;
  }
  const m = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?![a-z])/i.exec(s);
  if (!m) {
    const h24 = /(?:\b(?:at|time|from|starts?|around|by|till|until)|@)\s*:?\s*([01]?\d|2[0-3])[:.]([0-5]\d)\b/i.exec(s);
    if (h24) {
      const h = Number(h24[1]);
      // Without am/pm, 1–9 o'clock means an afternoon or evening event; 10–11 a morning one.
      const pm = h >= 12 || (h >= 1 && h <= 9 && !/\bmorning\b/i.test(s));
      return `${h % 12 || 12}:${h24[2]} ${pm ? "PM" : "AM"}`;
    }
    const bare = /\b(?:time|at|around|by)\s+(\d{1,2})\b(?!\s*(?:st|nd|rd|th|\/|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/i.exec(s);
    if (bare && Number(bare[1]) >= 1 && Number(bare[1]) <= 12) {
      const h = Number(bare[1]);
      return `${h}:00 ${h >= 10 && h <= 11 && /\bmorning\b/i.test(s) ? "AM" : h === 12 || h <= 9 ? "PM" : "AM"}`;
    }
    if (/\b(noon|midday|dopahar 12)\b/i.test(s)) return "12:00 PM";
    if (/\bmidnight\b/i.test(s)) return "12:00 AM";
    if (/after (asr)/i.test(s)) return "4:30 PM";
    if (/after (jumu'?ah|jummah|juma|jumma)/i.test(s)) return "2:30 PM";
    if (/after (maghrib)/i.test(s)) return "7:00 PM";
    if (/after (isha)/i.test(s)) return "9:00 PM";
    if (/\b(dinner)\b/i.test(s)) return "8:00 PM";
    if (/\b(lunch|afternoon)\b/i.test(s)) return "1:00 PM";
    if (/\b(morning|brunch)\b/i.test(s)) return "11:00 AM";
    return null;
  }
  const h = Number(m[1]);
  if (h < 1 || h > 12) return null;
  return `${h}:${m[2] ?? "00"} ${m[3].replace(/\./g, "").toUpperCase()}`;
}

const CITIES = [
  "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Hyderabad", "Sialkot",
  "Gujranwala", "Bahawalpur", "Sargodha", "Sukkur", "Abbottabad", "Mardan", "Gujrat", "Sahiwal", "Murree", "Dubai",
  "Abu Dhabi", "Sharjah", "Doha", "Riyadh", "Jeddah", "London", "Manchester", "Birmingham", "Toronto", "New York", "Houston", "Chicago",
];
const CITY_ALIASES: [RegExp, string][] = [
  [/\b(faislabad|faisalbad|fsd|lyallpur)\b/i, "Faisalabad"], [/\b(isb|islo|isloo|islamabd)\b/i, "Islamabad"], [/\b(khi|karachii|karchi)\b/i, "Karachi"],
  [/\b(lhr|lahor|lahroe)\b/i, "Lahore"], [/\b(pindi|rwp)\b/i, "Rawalpindi"], [/\b(multn|mltn)\b/i, "Multan"], [/\b(peshwar|pesh)\b/i, "Peshawar"], [/\b(hyd|hydrabad|hyderbad|haidarabad)\b/i, "Hyderabad"],
];
/** A street address in the message ("House 14, Street 7, F-10/2", "3-C Main Boulevard, Gulberg III", "Club Road, Civil Lines"), or null. */
export function parseAddress(s: string): string | null {
  const start = /\b(?:House|H\.?\s?No\.?|Plot|Flat|Apartment|Apt|Shop|Office|Bungalow)\s*#?\s*\d[\w/-]*|\b\d{1,4}(?:-?[A-Za-z])?,?\s+(?:Block|Street|St\.?|Road|Rd|Lane|Main|Canal|Sector|Phase|Jail|Mall)\b|\bKhayaban[\w-]*|\b(?:\p{Lu}[\p{L}-]+\s+){1,2}(?:Road|Boulevard|Avenue)\b|\bThe Mall\b|\b[A-Z]-\d{1,2}\/\d\b/u.exec(s);
  if (!start) return null;
  let tail = s.slice(start.index);
  const cut = tail.search(new RegExp(`[.!?\\n—–]|\\s+(?:mein|me|pe|par|on|at)\\b|,?\\s*\\b(?:${CITIES.join("|")})\\b`, "i"));
  if (cut > 0) tail = tail.slice(0, cut);
  const out = tail.replace(/[\s,;:-]+$/, "").trim();
  return out.length >= 4 ? out.slice(0, 160) : null;
}

export function parseCity(s: string): string | null {
  return CITIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(s)) ?? CITY_ALIASES.find(([re]) => re.test(s))?.[1] ?? null;
}

const VENUE_SUFFIX =
  "Hall|Halls|Banquet|Banquets|Marquee|Marquees|Garden|Gardens|Lawn|Lawns|Hotel|Club|Courtyard|House|Farm|Farmhouse|Centre|Center|Restaurant|Rooftop|Terrace|Palace|Pavilion|Grounds|Arena|Auditorium|Lounge|Cafe|Café|Inn|Resort|Masjid|Mosque|Studio|Gallery|Mall|Plaza|Manor|Villa|Residence|Haveli|Gymkhana";
/** Well-known hotels and venues, written as people do ("PC", "Serena", "Marriott"). */
const VENUE_BRANDS: [RegExp, string][] = [
  [/\b(pearl continental|pc hotel|\bpc\b)/i, "Pearl Continental"], [/\bmarriott\b/i, "Marriott"], [/\bserena\b/i, "Serena Hotel"], [/\bavari\b/i, "Avari"],
  [/\bm[oö]venpick\b/i, "Mövenpick"], [/\bramada\b/i, "Ramada"], [/\bfaletti'?s\b/i, "Faletti's Hotel"], [/\bnishat hotel\b/i, "Nishat Hotel"], [/\bexpo cent(re|er)\b/i, "Expo Centre"],
  [/\bmonal\b/i, "Monal"], [/\broyal palm golf (?:&|and) country club\b/i, "Royal Palm Golf & Country Club"],
  [/\bmarquee (\d{1,3})\b/i, "Marquee $1"], [/\bhall (\d{1,3})\b/i, "Hall $1"],
];
const cap1 = (w: string) => w[0].toUpperCase() + w.slice(1);
const titleWords = (v: string) => v.replace(/(^|\s)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
const NOT_VENUE = /^(Jumu'?ah|Maghrib|Isha|Asr|Zuhr|Fajr|Noon|Midnight|Sunset|Home|Our|My|The|Night|Mehndi|Baraat|Barat|Walima|Waleema|Nikah|Dholki)$/i;

/** A venue name: "at Pearl Garden Hall", "venue: The Orchard", or a capitalised phrase ending in Hall, Marquee, Hotel… */
export function parseVenue(s: string): string | null {
  // "Masjid e Tooba", "Masjid-e-Noor", "Jamia Ashrafia".
  const prefixed = /\b(Jamia Masjid|Masjid|Jamia)(?:[\s-]+(?:e|i|ul|al)[\s-]+|\s+)(\p{Lu}[\p{L}'-]+)/u.exec(s);
  if (prefixed && !parseCity(prefixed[2])) return prefixed[0].replace(/\s*-\s*/g, "-");
  for (const [re, name] of VENUE_BRANDS) {
    const m = re.exec(s);
    if (m) {
      const city = parseCity(s.slice(m.index + m[0].length, m.index + m[0].length + 20));
      const v = name.replace("$1", m[1] ?? "");
      return city && !/Hotel|Centre/.test(v) && /^(Pearl Continental|Marriott|Avari|Mövenpick|Ramada)$/.test(v) ? `${v} ${city}` : v;
    }
  }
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
  const suffixed = new RegExp(`((?:(?:\\p{Lu}[\\p{L}'&.-]*|&)\\s+){0,5}(?:${VENUE_SUFFIX}))\\b`, "u").exec(s);
  if (suffixed) return clean(suffixed[1]);
  // "at monal islamabad", "at cafe aylanto, islamabad": whatever sits between "at" and the city.
  const beforeCity = new RegExp(`\\bat\\s+((?:[\\p{L}'&.-]+\\s+){0,2}[\\p{L}'&.-]+),?\\s+(?:${CITIES.join("|")}|${CITY_ALIASES.map(([re]) => re.source.replace(/\\b/g, "")).join("|")})\\b`, "iu").exec(s);
  if (beforeCity && !/^(home|our|my|the|a|an|night|noon|\d)/i.test(beforeCity[1]) && !parseDates(beforeCity[1]).length) {
    const v = clean(titleWords(beforeCity[1]));
    if (v) return v;
  }
  // Typed in lower case: "faisal masjid", "Badshahi mosque", "Royal Palm marquee".
  const low = VENUE_SUFFIX.toLowerCase();
  const lower = new RegExp(`\\b((?:[\\p{L}][\\p{L}'&.-]*\\s+){1,3})(${low})\\b`, "iu").exec(s);
  if (lower) {
    const skip = /^(the|a|an|at|in|on|of|our|my|your|their|same|that|this|new|big|small|nice|good|wedding|shaadi|mehndi|baraat|walima|nikah|dholki|engagement|party|event|events|all|every|am|pm|baje|ko|mein|me|par|pe|hai|ka|ki|ke|and|aur|venue|is|will|be|near|local|nearby|any|some|its|it's|wali|wala)$/i;
    let words = lower[1].trim().split(/\s+/);
    while (words.length && (skip.test(words[0]) || /\d/.test(words[0]) || parseCity(words[0]))) words = words.slice(1);
    if (words.length) return clean(titleWords(`${words.join(" ")} ${lower[2]}`));
  }
  return null;
}

const STOP = new Set([
  "A", "An", "The", "And", "For", "Of", "In", "On", "At", "With", "Our", "My", "We", "I", "Me", "Make", "Please", "Mehndi", "Baraat", "Barat", "Walima", "Waleema",
  "Nikah", "Wedding", "Shaadi", "Dholki", "Engagement", "Aqiqah", "Birthday", "Anniversary", "Grand", "Opening", "Gala", "Handover", "Baby", "Son", "Daughter",
  ...MONTHS.map((m) => m[0].toUpperCase() + m.slice(1)), "January", "February", "March", "April", "June", "July", "August", "September", "October", "November", "December",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "It", "It's", "Its", "Hi", "Hiya", "Hello", "Salam", "Ok", "So", "This", "That", "Client", "Planner", "Event", "Card", "Details", "Dulha", "Dulhan", "Groom", "Bride", "Masjid", "Mosque", "Hall", "Hotel", "Marquee", "Jumu'ah", "Jumuah", "Urdu", "English", "Pakistan",
  "InshaAllah", "Inshallah", "InshAllah", "Insha'Allah", "MashaAllah", "Mashallah", "Alhamdulillah", "Bismillah", "Salaam", "Assalam", "Ameen",
]);
const isName = (w: string) => /^\p{Lu}[\p{L}'-]{1,20}$/u.test(w) && !STOP.has(w) && !CITIES.some((c) => c.split(" ")[0] === w);

/** One name found; the other may come as "the groom is Daniyal" or "Bilal k sath" (with Bilal). */
function withPartner(s: string, a: string): { a: string; b?: string } {
  const other =
    /\b(?:groom|bride|dulha|dulhan)(?:'s name)? is\s+(\p{L}[\p{L}'-]+)/iu.exec(s)?.[1] ??
    /\b(?:engagement|engaged|wedding|marriage|nikah|married|marrying)\s+(?:is\s+)?(?:to|with)\s+(\p{Lu}[\p{L}'-]+)/u.exec(s)?.[1] ?? /(\p{L}[\p{L}'-]+)\s+(?:k|ke|kay|ki)\s+(?:sath|saath|satth)\b/iu.exec(s)?.[1] ?? /\b(?:marrying|with)\s+(\p{Lu}[\p{L}'-]+)/u.exec(s)?.[1];
  return other && isName(cap1(other)) && cap1(other) !== a ? { a, b: cap1(other) } : { a };
}

/** Names: "X and Y", "X & Y", "X weds Y", "for X", "X's", "X turns". */
export function parseNames(s: string, occasion: Occasion | null): { a: string; b?: string } | null {
  const bare = (w: string) => w.replace(/['’]s$/, "");
  // Labelled lines: "Dulha: Faizan / Dulhan: Komal", in the order written.
  const g = /\b(?:groom|dulha)(?:'s name)?\s*[:=–-]\s*(\p{L}[\p{L}'-]+)/iu.exec(s);
  const b = /\b(?:bride|dulhan)(?:'s name)?\s*[:=–-]\s*(\p{L}[\p{L}'-]+)/iu.exec(s);
  if (g && b && isName(cap1(g[1])) && isName(cap1(b[1]))) return g.index < b.index ? { a: cap1(g[1]), b: cap1(b[1]) } : { a: cap1(b[1]), b: cap1(g[1]) };
  // Pairs, with family names on either side: "Muhammad Owais Khan weds Fiza Batool".
  const pair = /((?:\p{Lu}[\p{L}'-]+\s+){0,2}\p{Lu}[\p{L}'-]+)\s*(?:&|\band\b|\bweds\b|\+|\baur\b)\s*(\p{Lu}[\p{L}'-]+(?:\s+\p{Lu}[\p{L}'-]+){0,2})/u.exec(s);
  if (pair) {
    const left = pair[1].split(/\s+/).map(bare);
    while (left.length && !isName(left[0])) left.shift();
    const right: string[] = [];
    for (const w of pair[2].split(/\s+/).map(bare)) {
      if (!isName(w)) break;
      right.push(w);
    }
    // "Hamid and Rameen Siddiqui" (a couple's anniversary): the family name is shared, so first names.
    if (occasion === "anniversary" && left.length === 1 && right.length > 1) right.splice(1);
    if (left.length && left.every(isName) && right.length) return { a: left.join(" "), b: right.join(" ") };
  }
  // "Laraib's nikah … Hamid ke sath", "my cousin Eman's engagement to Shayan": the one named with "'s" / "ka" and their partner.
  const partner = /(\p{Lu}[\p{L}'-]+)\s+(?:k|ke|kay)\s+(?:sath|saath|satth)\b/u.exec(s)?.[1] ?? /\b(?:engagement|engaged|wedding|marriage|nikah|married|marrying)\s+(?:is\s+)?(?:to|with)\s+(\p{Lu}[\p{L}'-]+)/u.exec(s)?.[1];
  if (partner && isName(partner)) {
    const main = [...s.matchAll(/(\p{Lu}[\p{L}-]+?)(?:['’]s\b|\s+(?:ka|ki|ke)\b)/gu)].map((m) => m[1]).find((w) => isName(w) && w !== partner);
    if (main) return { a: main, b: partner };
  }
  // "It's my birthday! I'm Alishba".
  const me = /\b(?:I'?m|I am|my name is|mera naam|this is)\s+(\p{Lu}[\p{L}'-]+)/u.exec(s);
  if (me && isName(me[1]) && occasion && ["birthday", "corporate", "anniversary"].includes(occasion)) return { a: me[1] };
  if (occasion === "corporate") {
    const co = /\bfor\s+((?:\p{Lu}[\p{L}&'-]*\s?){1,4})/u.exec(s);
    if (co) return { a: co[1].trim() };
  }
  // Typed in lower case: "nikah of sara and ali".
  const lower = /\b(?:of|for|names? (?:are|is|to)|couple(?: is)?)\s+([a-z][a-z'-]{1,20})\s+(?:and|&|aur|weds)\s+([a-z][a-z'-]{1,20})\b/i.exec(s);
  if (lower) {
    const cap = (w: string) => w[0].toUpperCase() + w.slice(1).toLowerCase();
    const [a, b] = [cap(lower[1]), cap(lower[2])];
    if (isName(a) && isName(b) && !/^(Our|My|The|His|Her|Their|Family|Friends)$/.test(a)) return { a, b };
  }
  // Known first names, in any case or script: "nikkah of iqra n usman", "shadi hai faraz aur komal ki".
  // The spelling they typed is the spelling on the card ("Usama" stays Usama, not Osama).
  const known = knownNames(s).map((k) => ({ ...k, en: /[؀-ۿ]/.test(s[k.at]) ? k.en : s.slice(k.at, k.at + k.len).replace(/['’]s$/, "").replace(/^\p{Ll}/u, (c) => c.toUpperCase()) }));
  // "Sana ka nikah hai Umer ke sath": the partner named with "ke sath" / "to" wins over other names nearby.
  const partnered = known.length >= 1 ? withPartner(s, known[0].en) : null;
  if (partnered?.b && known.length >= 1 && /\b(k|ke|kay|ki)\s+(sath|saath)\b|\b(engagement|engaged|wedding|marriage|nikah|married|marrying)\s+(?:is\s+)?(to|with)\b/i.test(s)) return partnered;
  if (known.length >= 2 && known[1].at - known[0].at < 80) {
    const between = s.slice(known[0].at, known[1].at).replace(/^\S+/, "");
    if (/(\band\b|&|\baur\b|\bn\b|\bweds\b|\+|\/|اور|\sو\s|,|\bk[ea]?y? sath\b|\bke saath\b|\bwith\b|\bgroom is\b|\bbride is\b|\bmarrying\b|\bse\b)/i.test(between)) return { a: known[0].en, b: known[1].en };
  }
  if (known.length >= 1 && /\b(of|for|named|called|baby|son|daughter|beti|beta|betay|betey|bete|bhai|behn|behan|bhen|cousin|sister|brother|father|mother|dad|mom|abbu|ammi|abba|amma|husband|wife|uncle|aunty|aunt|khala|phuppo|chacha|mamu|nana|nani|dada|dadi|grandfather|grandmother|friend)\b/i.test(s.slice(Math.max(0, known[0].at - 25), known[0].at))) return withPartner(s, known[0].en);
  if (known.length >= 1 && /^\s*(?:turning|turns|is turning|ki salgirah|'s birthday|ki|ka|ke)\b/i.test(s.slice(known[0].at + known[0].len))) return withPartner(s, known[0].en);
  const single =
    /\b(?:for|of|named|called|name is|baby|son|daughter|father|mother|dad|mom|abbu|ammi|husband|wife|brother|sister|cousin|friend|behen|behan|bhai|beti|beta)(?:\s+(?:boy|girl|our|my|little|dear|beloved))*\s+(\p{Lu}[\p{L}'-]+)/u.exec(s) ?? /\b(\p{Lu}[\p{L}'-]+)(?:'s|\s+turns|\s+turning)\b/u.exec(s);
  if (single && isName(single[1])) {
    // "Areej's wedding … the groom is Daniyal".
    return withPartner(s, bare(single[1]));
  }
  // Lower case, at the start: "mehwish turning 30".
  const turning = /^\s*([a-z][a-z'-]{2,20})\s+(?:is\s+)?(?:turning|turns)\b/i.exec(s);
  if (turning && isName(cap1(turning[1]))) return { a: cap1(turning[1]) };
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

  // "Kindly RSVP by 10 February": a reply-by date, not another event.
  const rsvpBy = /\b(?:kindly\s+|please\s+)?(?:rsvp|reply|respond|confirm)\s+(?:by|before|till|until|latest by|no later than)\s+[^.;\n]{3,30}/i.exec(s);
  const dates = parseDates(rsvpBy ? s.replace(rsvpBy[0], " ") : s, today);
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
    // "Walima reception of …" with one date: just that event, not a whole three-day wedding.
    const only = n === 1 && kinds.length > 1 && parseKinds(s).length === 1 && kinds.includes(parseKinds(s)[0]) ? [newEvent(parseKinds(s)[0], dates[0], r.city, 0)] : null;
    const filled = only ?? (n === 1 && kinds.length > 1 ? kinds.map((k, i) => (i === 0 ? events[0] : newEvent(k, addDays(dates[0], i), r.city, i))) : events);
    r = { ...r, events: filled, rsvp: { ...r.rsvp, deadline: addDays(filled[0].date, -10) } };
    understood.push(dates.length > 1 ? `${dates.length} dates` : new Date(`${dates[0]}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
  } else missing.push("the date");

  const deadline = rsvpBy ? parseDates(rsvpBy[0], today)[0] : undefined;
  if (deadline && deadline <= r.events[0].date) r = { ...r, rsvp: { ...r.rsvp, deadline }, sections: { ...r.sections, rsvp: true } };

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

  // Business events read formal, and a child's party playful, unless they say otherwise.
  const child = occasion === "birthday" && (/\b(?:turns?|turning)\s+([1-9]|1[0-2])\b/i.test(s) || /\b(kids?|unicorn|cartoon|princess|superhero|dinosaur)\b/i.test(s));
  const tone = parseTone(s) ?? (occasion === "corporate" ? "formal" : child ? "playful" : "warm");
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
  if (/\b(english only|only english|no urdu|without urdu)\b/i.test(s)) r = { ...r, locale: { default: "en", bilingual: false } };
  else if (/\burdu\b/i.test(s) && !/\b(can'?t|cannot|don'?t|doesn'?t) (read|speak|understand) urdu\b/i.test(s)) r = { ...r, locale: { default: /urdu (first|card|default|only|mein|me|main)|in urdu|urdu wala/i.test(s) ? "ur" : "en", bilingual: true } };
  if (/\bno music\b/i.test(s)) r = { ...r, music: "off" };

  const m = parseMoods(s);
  const colours = parseColours(s);
  const dark = darkWanted(s);
  const ranked = rankDirections(occasion, m, colours, dark);
  r = { ...r, base: ranked[0].slug };
  if (colours.length) {
    // The main colour leads; gold or silver named alongside it becomes the accent.
    const metal = (c: string) => c === "#B08A3E" || c === "#AEB7C2";
    const lead = colours.filter((c) => !metal(c)).concat(colours.filter(metal));
    const mode = dark ?? (hexToOklch(lead[0])!.l < 0.45 ? true : false) ? "dark" : "light";
    r = { ...r, palette: { kind: "custom", color: lead[0], mode, ...(lead[1] && lead[1] !== lead[0] ? { accent: lead[1] } : {}) } };
    understood.push(`${colours.length > 1 ? "colours" : "colour"} ${colours.map((c) => Object.entries(namedColours).find(([, v]) => v === c)?.[0] ?? c).join(" & ")}`);
  }
  else if (dark !== undefined && (ranked[0].tone === "dark") !== dark) {
    // "dark theme" on a light design (or the reverse): keep the style, in its own hue, the other way round.
    r = { ...r, palette: { kind: "custom", color: oklchToHex({ l: dark ? 0.32 : 0.72, c: 0.09, h: ranked[0].hue }), mode: dark ? "dark" : "light" } };
  }
  if (m.length) understood.push(m.join(", "));
  return { recipe: r, understood, missing, ranked };
}

export { moods };

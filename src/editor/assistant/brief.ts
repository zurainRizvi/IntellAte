/**
 * Walkthroughs (a 3D world like Lantern Journey, or a fly-through of an office)
 * are made by the studio, not in the card editor. When someone asks for one, the
 * assistant fills in the right studio brief from what they've already said, so
 * they only add what's missing and send it for a quote.
 */
import { namedColours, type Occasion } from "../catalog";
import { parseCity, parseColours, parseDates, parseKinds, parseMoods, parseNames, parseOccasion, parseVenue } from "../intent";
import type { Recipe } from "../recipe";

export type BriefKind = "cinematic" | "website";
export type BriefValues = Record<string, string | string[]>;
export type Brief = { kind: BriefKind; values: BriefValues };

/** Where the chat leaves a brief for the brief page to pick up (this tab only, never in the link). */
export const briefKey = (kind: BriefKind) => `intellate-brief:${kind}`;

/** "a 3D walkthrough", "like Lantern Journey", "a virtual tour of our office", "guests walk through the venues". */
export const WALKTHROUGH =
  /\b(3d|3-d|three[ -]?d|walk ?-?throu?g?h|walk ?thru|lantern journey|virtual tour|fly ?-?(?:through|over)|cinematic (?:journey|world|experience|walk|tour)|tour of (?:my|our|the) (?:office|showroom|factory|site|home|house|venue|project|building|clinic|school|campus)|(?:office|showroom|factory|site|project|campus|building) tour|guests? (?:can |could )?(?:walk|scroll|fly) (?:through|around|into))\b/i;

const BUSINESS = /\b(office|company|business|showroom|factory|shop|store|clinic|school|campus|firm|brand|startup|agency|housing|society|real estate|builders?|project site|head ?office|our team)\b/i;

const OCCASION_CHIP: Partial<Record<Occasion, string>> = {
  wedding: "Wedding",
  mehndi: "Wedding",
  dholki: "Wedding",
  nikah: "Nikah",
  engagement: "Engagement",
  anniversary: "Anniversary",
  birthday: "Birthday",
  corporate: "Business event",
};
const EVENT_CHIP: Record<string, string> = { mehndi: "Mehndi", baraat: "Baraat", waleema: "Walima", nikah: "Nikah", dholki: "Dholki" };
const MOOD_CHIP: Record<string, string> = { royal: "Royal", dreamy: "Dreamy", traditional: "Traditional", modern: "Modern", playful: "Playful", calm: "Calm", minimal: "Calm", elegant: "Royal" };
const colourName = (hex: string) => Object.entries(namedColours).find(([, v]) => v === hex)?.[0];
const uniq = <T,>(xs: T[]) => xs.filter((x, i) => x !== undefined && x !== null && x !== "" && xs.indexOf(x) === i);

/**
 * The brief, filled from this message and (for a card already started) the card.
 * `s` is the normalized message, `typed` the words as typed.
 */
export function briefFromChat(s: string, typed: string, recipe: Recipe, first: boolean, today: Date): Brief {
  const card = first ? null : recipe;
  const occ = parseOccasion(s) ?? card?.occasion ?? null;
  const business = occ === "corporate" || (BUSINESS.test(s) && !/\b(wedding|shaadi|nikah|mehndi|baraat|walima|engagement|birthday)\b/i.test(s));
  const names = parseNames(s, occ);
  const venues = uniq([parseVenue(typed) ?? undefined, ...(card?.events.map((e) => (/^venue name$/i.test(e.venue) ? undefined : e.venue)) ?? [])]) as string[];
  const city = parseCity(s) ?? card?.city;
  const fromCard = card?.palette.kind === "custom" ? [card.palette.color, card.palette.accent].filter(Boolean).map((c) => colourName(c!)) : [];
  const colours = uniq([...parseColours(s).map(colourName), ...(parseColours(s).length ? [] : fromCard)]) as string[];

  if (business) {
    const company = (names?.a ?? (card?.occasion === "corporate" ? card.people.primary.en : undefined))?.replace(/['’]s?$/, "");
    const values: BriefValues = {
      ...(company ? { business: company } : {}),
      what: typed.trim().slice(0, 600),
      style: "Cinematic 3D",
      features: uniq(["Maps", /\burdu\b/i.test(s) ? "Urdu & English" : undefined, /\bvideo\b/i.test(s) ? "Video hero" : undefined, /\bwhatsapp\b/i.test(s) ? "WhatsApp button" : undefined]) as string[],
    };
    return { kind: "website", values };
  }

  const dates = parseDates(s, today);
  const kinds = uniq([...parseKinds(s), ...(card?.events.map((e) => e.kind) ?? [])]);
  const who = names ? [names.a, names.b].filter(Boolean).join(" & ") : card ? [card.people.primary.en, card.people.secondary?.en].filter(Boolean).join(" & ") : undefined;
  const places = [venues.length ? `Venues: ${venues.join(", ")}` : "", city ? `City: ${city}` : ""].filter(Boolean).join(". ");
  const values: BriefValues = {
    ...(who ? { name: who } : {}),
    ...(occ && OCCASION_CHIP[occ] ? { occasion: OCCASION_CHIP[occ]! } : {}),
    ...(kinds.length ? { events: uniq(kinds.map((k) => EVENT_CHIP[k] ?? "Other")) as string[] } : {}),
    ...(dates[0] ?? card?.events[0]?.date ? { firstDate: dates[0] ?? card!.events[0].date } : {}),
    places: [places, `In their words: “${typed.trim().slice(0, 500)}”`].filter(Boolean).join("\n"),
    ...(parseMoods(s).some((m) => MOOD_CHIP[m]) ? { mood: uniq(parseMoods(s).map((m) => MOOD_CHIP[m])) as string[] } : {}),
    ...(colours.length ? { colours: colours.join(" and ") } : {}),
    extras: uniq([
      /\blanterns?\b/i.test(s.replace(/lantern journey/gi, " ")) ? "Your names in lanterns" : undefined,
      /\b(sound|music|audio)\b/i.test(s) ? "Ambient sound" : undefined,
      /\brsvp\b/i.test(s) || card?.sections.rsvp ? "RSVP inside" : undefined,
      /\burdu\b/i.test(s) || card?.locale.bilingual ? "Urdu & English" : undefined,
    ]) as string[],
  };
  return { kind: "cinematic", values };
}

/** The reply that goes with a brief: what was filled in, and what's still needed. */
export function briefReply(b: Brief, first: boolean, s = ""): string {
  const price = /\b(how much|price|prices|cost|costs|charges?|rate|budget|kitna|kitne)\b/i.test(s) ? "It's priced by quote, because every walkthrough is built for you. " : "";
  return price + replyFor(b, first);
}

function replyFor(b: Brief, first: boolean): string {
  const v = b.values;
  if (b.kind === "website") {
    const got = v.business ? ` for ${v.business}` : "";
    return `A walkthrough of your office or project, like the Northbeam Cinematic site, is a 3D website the studio builds${got}. I've filled in the website brief with what you've told me. Add ${v.business ? "" : "the business name, "}what guests should see along the way and when you need it, then send it for a quote. Nothing is charged online.`;
  }
  const got = [v.name, v.occasion && String(v.occasion).toLowerCase(), v.firstDate && new Date(`${v.firstDate}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })].filter(Boolean).join(", ");
  const missing = [!v.name && "whose celebration it is", !v.firstDate && "the date", "the places and moments guests should walk through", "when you need it"].filter(Boolean) as string[];
  const tail = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}` : missing[0];
  return `A 3D walkthrough like Lantern Journey is made by the studio: guests scroll through your venues and moments, and it ends with your names. I've started the brief for you${got ? ` (${got})` : ""}. Add ${tail}, then send it for a quote. Nothing is charged online.${first ? "" : " Your card here stays saved, so you can come back to it."}`;
}

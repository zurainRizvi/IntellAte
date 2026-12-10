import { z } from "zod";
import { cardConfigs } from "@/cards";
import { childBlessing, furqanBlessing, music as musicSrc } from "@/cards/kit";
import { cardConfig, entranceKind, eventKind, motifKind, sceneKind, scheduleItem, type CardConfig, type CardConfigInput, type EventLook, type Text } from "@/engine/schema";
import { directionBySlug, entrances, knownFonts, musicTracks, occasions, type Occasion } from "./catalog";
import { fixLegibility, paletteFromColour, type LegibilityReport } from "./palette";
import { eventPresets, fill, occasionWords, type Tone } from "./wording";

/**
 * A Recipe is everything a visitor chose: content plus style choices that
 * point into the design system. `composeCard` turns it into a full CardConfig.
 * Recipes are small, so they travel in share links and order requests.
 */

const short = z.string().max(160);
const long = z.string().max(700);
const txt = z.object({ en: long, ur: long.optional() });
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const occasionId = z.enum(["wedding", "nikah", "mehndi", "dholki", "engagement", "aqiqah", "birthday", "anniversary", "corporate"]);
export const toneId = z.enum(["warm", "formal", "playful"]);
export const visualId = z.union([z.literal("film"), z.literal("backdrop"), sceneKind.exclude(["video"])]);
export type Visual = z.infer<typeof visualId>;

export const paletteChoice = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("base") }),
  z.object({ kind: z.literal("house"), slug: z.string().regex(/^[a-z0-9-]+$/) }),
  z.object({ kind: z.literal("custom"), color: hex, mode: z.enum(["light", "dark"]) }),
]);
export type PaletteChoice = z.infer<typeof paletteChoice>;

const fontName = z.string().refine((n) => knownFonts.has(n.trim().toLowerCase()), "Unknown font");

export const eventContent = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/).max(40),
  kind: eventKind,
  name: txt,
  subtitle: txt,
  date: z.iso.date(),
  time: short,
  venue: short,
  address: short.default(""),
  city: short,
  dressCode: txt,
  message: txt,
  mapQuery: short,
  schedule: z.array(scheduleItem).max(8).default([]),
});
export type EventContent = z.infer<typeof eventContent>;

export const recipeSchema = z.object({
  v: z.literal(1),
  occasion: occasionId,
  tone: toneId,
  base: z.string().regex(/^[a-z0-9-]+$/),
  palette: paletteChoice,
  fonts: z.object({ display: fontName, body: fontName }).nullable(),
  visual: visualId.nullable(),
  entrance: entranceKind.nullable(),
  motif: motifKind.nullable(),
  /** null = the direction's own track; "off" = no music; else a track id. */
  music: z.string().regex(/^[a-z0-9-]+$/).nullable(),
  people: z.object({ primary: txt, secondary: txt.optional(), initials: z.string().max(4) }),
  host: z.object({ line: txt, subline: txt.optional() }),
  headline: txt,
  wording: z.object({ greeting: txt, body: txt }),
  farewell: z.object({ title: txt, body: txt }),
  share: txt.nullable(),
  city: short,
  events: z.array(eventContent).min(1).max(6),
  locale: z.object({ default: z.enum(["en", "ur"]), bilingual: z.boolean() }),
  sections: z.object({ blessing: z.boolean(), scratch: z.boolean(), countdown: z.boolean(), schedule: z.boolean(), farewell: z.boolean(), rsvp: z.boolean() }),
  rsvp: z.object({ deadline: z.iso.date(), maxGuests: z.number().int().min(1).max(50) }),
  /** Things the visitor asked for that the editor can't make; the studio follows up. */
  wishes: z.array(z.string().max(300)).max(20),
});
export type Recipe = z.infer<typeof recipeSchema>;

/* ------------------------------------------------------------------ dates */

const pad = (n: number) => String(n).padStart(2, "0");
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const atNoon = (iso: string) => new Date(`${iso}T12:00:00`);

export function weekday(iso: string): Text {
  const d = atNoon(iso);
  return { en: d.toLocaleDateString("en-GB", { weekday: "long" }), ur: d.toLocaleDateString("ur-PK", { weekday: "long" }) };
}
function monthYear(iso: string): Text {
  const d = atNoon(iso);
  return { en: d.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), ur: d.toLocaleDateString("ur-PK-u-nu-arabext", { month: "long", year: "numeric" }) };
}
function longDate(iso: string): Text {
  const d = atNoon(iso);
  return {
    en: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    ur: d.toLocaleDateString("ur-PK-u-nu-arabext", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  };
}
/** "7:30 PM" → "19:30"; falls back to 19:00. */
export function clock(time: string): string {
  const m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(time);
  if (!m) return "19:00";
  let h = Number(m[1]);
  const min = m[2] ?? "00";
  const ap = m[3]?.toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  if (!ap && h < 9) h += 12;
  return `${pad(Math.min(23, h))}:${min}`;
}
export const addDays = (iso: string, n: number) => {
  const d = atNoon(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

/* ----------------------------------------------------------------- builders */

export const initialsOf = (a: string, b?: string) =>
  b ? `${a.trim()[0] ?? ""}${b.trim()[0] ?? ""}`.toUpperCase() : (a.trim().match(/\b\p{L}/gu) ?? []).slice(0, 2).join("").toUpperCase() || "I";

export function newEvent(kind: CardConfig["events"][number]["kind"], date: string, city: string, index: number): EventContent {
  const p = eventPresets[kind];
  return {
    id: `${kind}-${index + 1}`,
    kind,
    name: { en: p.name[0], ur: p.name[1] },
    subtitle: { en: p.subtitle[0], ur: p.subtitle[1] },
    date,
    time: p.time,
    venue: "Venue name",
    address: "",
    city,
    dressCode: { en: p.dress[0], ur: p.dress[1] },
    message: { en: p.message[0], ur: p.message[1] },
    mapQuery: city,
    schedule: p.schedule,
  };
}

/** Fill all occasion wording from the templates for the given tone. */
export function applyWording(r: Recipe, tone: Tone = r.tone): Recipe {
  const w = occasionWords[r.occasion];
  const names = { a: r.people.primary, b: r.people.secondary };
  return {
    ...r,
    tone,
    host: { line: fill(w.host.line, names), subline: fill(w.host.subline, names) },
    headline: fill(w.headline[tone], names),
    wording: { greeting: fill(w.greeting[tone], names), body: fill(w.body[tone], names) },
    farewell: { title: fill(w.farewellTitle[tone], names), body: fill(w.farewellBody[tone], names) },
    share: null,
    sections: { ...r.sections, blessing: Boolean(w.blessing) && r.sections.blessing },
  };
}

const sampleNames: Record<Occasion, { a: Text; b?: Text }> = {
  wedding: { a: { en: "Ayaan", ur: "ایان" }, b: { en: "Zara", ur: "زارا" } },
  nikah: { a: { en: "Amal", ur: "امل" }, b: { en: "Hadi", ur: "ہادی" } },
  mehndi: { a: { en: "Sana", ur: "ثنا" }, b: { en: "Bilal", ur: "بلال" } },
  dholki: { a: { en: "Iqra", ur: "اقرا" } },
  engagement: { a: { en: "Hoorain", ur: "حورین" }, b: { en: "Ahad", ur: "احد" } },
  aqiqah: { a: { en: "Musa", ur: "موسیٰ" } },
  birthday: { a: { en: "Daniya", ur: "دانیہ" } },
  anniversary: { a: { en: "Nadia", ur: "نادیہ" }, b: { en: "Kamran", ur: "کامران" } },
  corporate: { a: { en: "Northbeam Builders", ur: "نارتھ بیم بلڈرز" } },
};

const bestDirection: Record<Occasion, string> = {
  wedding: "noor-e-safar",
  nikah: "mehr",
  mehndi: "rang-mahal",
  dholki: "dholak-raat",
  engagement: "kangan",
  aqiqah: "pehli-kiran",
  birthday: "jashn",
  anniversary: "chandi-saal",
  corporate: "northbeam-opening",
};

/** A complete starting recipe for an occasion, with fictional sample names. */
export function starterRecipe(occasion: Occasion, today = new Date()): Recipe {
  const names = sampleNames[occasion];
  const first = addDays(isoDate(today), 75);
  const city = "Lahore";
  const kinds = occasions.find((o) => o.id === occasion)!.kinds;
  const events = kinds.map((k, i) => newEvent(k, addDays(first, i), city, i));
  const r: Recipe = {
    v: 1,
    occasion,
    tone: "warm",
    base: bestDirection[occasion],
    palette: { kind: "base" },
    fonts: null,
    visual: null,
    entrance: null,
    motif: null,
    music: null,
    people: { primary: names.a, secondary: names.b, initials: initialsOf(names.a.en, names.b?.en) },
    host: { line: { en: "" } },
    headline: { en: "" },
    wording: { greeting: { en: "" }, body: { en: "" } },
    farewell: { title: { en: "" }, body: { en: "" } },
    share: null,
    city,
    events,
    locale: { default: "en", bilingual: true },
    sections: { blessing: true, scratch: occasion === "wedding", countdown: true, schedule: true, farewell: true, rsvp: true },
    rsvp: { deadline: addDays(first, -10), maxGuests: 6 },
    wishes: [],
  };
  return applyWording(r);
}

/* ------------------------------------------------------------------ compose */

const baseOf = (slug: string): CardConfig => cardConfigs[slug] ?? cardConfigs.mehr;
const isFootage = (slug: string) => Boolean(directionBySlug(slug)?.footage);

/** The visual a direction uses when the visitor hasn't picked one. */
export function defaultVisual(base: string): Visual {
  const cfg = baseOf(base);
  if (isFootage(base) || cfg.look.scene === "video") return "film";
  return cfg.look.scene as Visual;
}

export type Composed = { config: CardConfig; report: LegibilityReport; needsFilm: boolean };

export function composeCard(r: Recipe): Composed {
  const base = baseOf(r.base);
  const visual = r.visual ?? defaultVisual(r.base);
  const film = visual === "film" && isFootage(r.base);
  const keepBaseMedia = film || visual === base.look.scene;
  const scene = visual === "film" ? base.look.scene : visual === "backdrop" ? "video" : visual;
  const fonts = r.fonts ?? { display: base.look.fonts.display, body: base.look.fonts.body };
  const motif = r.motif ?? base.look.motif;

  // Palette → look + the event looks to cycle through.
  let lookBlock: CardConfigInput["look"];
  let eventLooks: EventLook[];
  if (r.palette.kind === "custom") {
    const made = paletteFromColour(r.palette, { fonts, motif, scene, scrim: base.look.scrim });
    lookBlock = made.look;
    eventLooks = [made.eventLook];
  } else {
    const src = r.palette.kind === "house" ? baseOf(r.palette.slug) : base;
    lookBlock = { ...structuredClone(src.look), fonts: { ...fonts, rtl: src.look.fonts.rtl }, motif, scene };
    eventLooks = src.events.map((e) => e.look);
  }

  const events = r.events.map((e, i) => {
    const lk: EventLook = { ...structuredClone(eventLooks[i % eventLooks.length]) };
    const baseEvent = base.events[i % base.events.length].look;
    if (keepBaseMedia && baseEvent.video) {
      lk.video = baseEvent.video;
      lk.poster = baseEvent.poster;
    } else {
      delete lk.video;
      delete lk.poster;
    }
    return { ...e, mapQuery: e.mapQuery || `${e.venue} ${e.city}`, day: weekday(e.date), look: lk };
  });

  const first = r.events[0];
  const blessingKind = occasionWords[r.occasion].blessing;
  const track = r.music === null ? base.media.music : r.music === "off" ? undefined : musicTracks.some((t) => t.id === r.music) ? musicSrc(r.music, "Original score") : undefined;
  const entrance = r.entrance ?? base.entrance.kind;
  const tapLabel = r.entrance && r.entrance !== base.entrance.kind ? entrances.find((x) => x.id === r.entrance)!.tap : base.entrance.tapLabel;

  const names = r.people.secondary ? fill(["{ab}", "{ab}"], { a: r.people.primary, b: r.people.secondary }) : r.people.primary;
  const when = longDate(first.date);
  const share = r.share ?? {
    en: `${names.en} · ${first.name.en} · ${first.city}, ${when.en}.`,
    ur: `${names.ur ?? names.en} · ${first.name.ur ?? first.name.en} · ${first.city}، ${when.ur}۔`,
  };

  const raw: CardConfigInput = {
    design: r.base,
    locale: r.locale,
    people: r.people,
    host: r.host,
    headline: r.headline,
    monthYear: monthYear(first.date),
    city: r.city,
    countdownTarget: `${first.date}T${clock(first.time)}:00+05:00`,
    blessing: !blessingKind ? null : blessingKind === "child" ? childBlessing : furqanBlessing,
    wording: r.wording,
    events,
    look: lookBlock,
    entrance: { kind: entrance, tapLabel },
    media: {
      opening: keepBaseMedia ? base.media.opening : undefined,
      closing: keepBaseMedia ? base.media.closing : undefined,
      music: track,
      version: base.media.version,
    },
    sections: { ...r.sections, blessing: r.sections.blessing && Boolean(blessingKind) },
    rsvp: r.rsvp,
    share: { message: share },
    farewell: r.farewell,
  };
  const parsed = cardConfig.parse(raw);
  const { config, report } = fixLegibility(parsed);
  return { config, report, needsFilm: film };
}

/** Safe parse for anything that arrives from storage, links or an LLM. */
export function parseRecipe(input: unknown): Recipe | null {
  const r = recipeSchema.safeParse(input);
  if (!r.success) return null;
  return cardConfigs[r.data.base] ? r.data : { ...r.data, base: "mehr" };
}

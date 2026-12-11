import { z } from "zod";
import { cardConfigs } from "@/cards";
import { childBlessing, furqanBlessing, music as musicSrc } from "@/cards/kit";
import { getPath, setPath } from "@/engine/draft";
import { parseColor } from "@/engine/noor/legibility";
import { cardConfig, entranceKind, layoutBlock, eventKind, motifKind, sceneKind, scheduleItem, type CardConfig, type CardConfigInput, type EventLook, type Text } from "@/engine/schema";
import { directionBySlug, entrances, knownFonts, musicTracks, occasions, type Occasion } from "./catalog";
import { clipById } from "./media";
import { fixLegibility, paletteFromColour, type LegibilityReport } from "./palette";
import { colourEntries, isOverridablePath, isTextPath, textEntries } from "./paths";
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
  /** `accent`: a second colour for lines, initials and buttons ("maroon and gold"). */
  z.object({ kind: z.literal("custom"), color: hex, mode: z.enum(["light", "dark"]), accent: hex.optional() }),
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

/** A picture or film for one page: from the gallery, the visitor's own file, or nothing. */
export const mediaRef = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("library"), id: z.string().regex(/^\/cards\/[a-z0-9-]+\/[a-z0-9.-]+$/) }),
  z.object({ kind: z.literal("upload"), id: z.string().regex(/^[a-z0-9-]{6,40}$/), name: z.string().max(120), type: z.enum(["video", "image"]) }),
  z.object({ kind: z.literal("none") }),
]);
export type MediaRef = z.infer<typeof mediaRef>;
const colourValue = z.string().max(40).refine((v) => !/url\(/i.test(v) && parseColor(v) !== null, "Not a colour");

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
  host: z.object({ line: txt, subline: txt.optional(), families: txt.optional() }),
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
  /** Exact words for any text on the card, by path (see paths.ts). Applied last. */
  texts: z.record(z.string().max(80), txt).default({}),
  /** Exact colours for any colour on the card, by path. Readability is still enforced. */
  colors: z.record(z.string().max(80), colourValue).default({}),
  /** Page order and schedule placement; null = the design's own. */
  layout: z.object({ order: z.array(layoutBlock).min(1).max(5), schedules: z.enum(["after-each", "together"]) }).nullable().default(null),
  /** Films/pictures per page; a missing key keeps what the style gives. */
  media: z
    .object({ opening: mediaRef.optional(), closing: mediaRef.optional(), events: z.record(z.string().regex(/^[0-5]$/), mediaRef).default({}) })
    .default({ events: {} }),
});
export type Recipe = z.infer<typeof recipeSchema>;
export type RecipeInput = z.input<typeof recipeSchema>;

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

/** Initials skip titles: "Dr. Hamza" → H. */
const untitled = (n: string) => n.trim().replace(/^(?:(?:Dr|Prof|Engr|Eng|Mr|Mrs|Ms|Miss|Capt|Col|Brig|Major|Hafiz|Syed|Syeda|Mufti|Maulana|Barrister|Justice|Advocate)\.?\s+)+/i, "");
export const initialsOf = (a: string, b?: string) =>
  b ? `${untitled(a)[0] ?? ""}${untitled(b)[0] ?? ""}`.toUpperCase() : (a.trim().match(/\b\p{L}/gu) ?? []).slice(0, 2).join("").toUpperCase() || "I";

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
    host: { line: fill(w.host.line, names), subline: fill(w.host.subline, names), families: r.host.families },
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
    texts: {},
    colors: {},
    layout: null,
    media: { events: {} },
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

export type Composed = { config: CardConfig; report: LegibilityReport; needsFilm: boolean; uploads: string[] };
/** Turns a visitor's own file into a URL (a blob: URL in the browser; a placeholder on the server). */
export type UploadResolver = (id: string) => string | undefined;
const placeholderUpload: UploadResolver = (id) => `/uploads/${id}`;

export function composeCard(r: Recipe, resolveUpload: UploadResolver = placeholderUpload): Composed {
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
  let parsed = cardConfig.parse(raw);

  // Media slots: gallery films, the visitor's own files, or nothing.
  const uploads: string[] = [];
  const resolve = (ref: MediaRef): { video?: string; poster?: string; image?: string } | null => {
    if (ref.kind === "none") return null;
    if (ref.kind === "library") {
      const clip = clipById(ref.id);
      return clip ? { video: clip.video, poster: clip.poster } : null;
    }
    const url = resolveUpload(ref.id);
    if (!url) return null;
    uploads.push(ref.id);
    return ref.type === "video" ? { video: url, poster: "" } : { image: url };
  };
  const m = r.media;
  let usesOwnFootage = false;
  if (m.opening) {
    const got = resolve(m.opening);
    parsed.media.opening = got?.video ? { video: got.video, poster: got.poster ?? "" } : undefined;
    if (got?.video) {
      parsed.look.scene = "video";
      usesOwnFootage = true;
    }
  }
  if (m.closing) {
    const got = resolve(m.closing);
    // A picture on the closing page shows behind the thank-you, without a film.
    parsed.media.closing = got?.video ? { video: got.video, poster: got.poster ?? "" } : got?.image ? { video: "", poster: got.image } : undefined;
  }
  for (const [k, ref] of Object.entries(m.events)) {
    const ev = parsed.events[Number(k)];
    if (!ev) continue;
    const got = resolve(ref);
    delete ev.look.video;
    delete ev.look.poster;
    if (got?.video) {
      ev.look.video = got.video;
      ev.look.poster = got.poster || undefined;
    }
    else if (got?.image) ev.look.backdrop = `center / cover no-repeat url("${got.image}"), ${ev.look.bg}`;
  }
  if (r.layout) parsed.layout = { ...r.layout };

  // Exact words and colours the visitor set, by path.
  for (const [path, value] of Object.entries(r.texts)) {
    if (isTextPath(path) && getPath(parsed, path) !== undefined) parsed = setPath(parsed, path, value);
  }
  for (const [path, value] of Object.entries(r.colors)) {
    if (isOverridablePath(path) && typeof getPath(parsed, path) === "string") parsed = setPath(parsed, path, value);
  }
  parsed = cardConfig.parse(parsed);

  const { config, report } = fixLegibility(parsed);
  return { config, report, needsFilm: film && !usesOwnFootage && !m.opening, uploads };
}

/**
 * A recipe that rebuilds a gallery card exactly, so a visitor can open any
 * design and change everything about it. Anything the recipe model doesn't
 * hold becomes a text or colour override.
 */
export function recipeFromCard(slug: string): Recipe | null {
  const cfg = cardConfigs[slug];
  if (!cfg) return null;
  const occasion = directionBySlug(slug)?.occasions[0] ?? "wedding";
  const r: Recipe = {
    v: 1,
    occasion,
    tone: "warm",
    base: slug,
    palette: { kind: "base" },
    fonts: null,
    visual: null,
    entrance: null,
    motif: null,
    music: null,
    people: structuredClone(cfg.people),
    host: structuredClone(cfg.host),
    headline: cfg.headline,
    wording: structuredClone(cfg.wording),
    farewell: structuredClone(cfg.farewell),
    share: cfg.share.message,
    city: cfg.city,
    events: cfg.events.map(({ id, kind, name, subtitle, date, time, venue, address, city, dressCode, message, mapQuery, schedule }) => ({
      id, kind, name, subtitle, date, time, venue, address, city, dressCode, message, mapQuery, schedule: schedule.slice(0, 8),
    })),
    locale: { ...cfg.locale },
    sections: { ...cfg.sections },
    rsvp: { ...cfg.rsvp },
    wishes: [],
    texts: {},
    colors: {},
    layout: null,
    media: { events: {} },
  };
  const { config } = composeCard(r);
  const want = new Map(textEntries(cfg).map((t) => [t.path, t.value]));
  for (const t of textEntries(config)) {
    const w = want.get(t.path);
    if (w && JSON.stringify(w) !== JSON.stringify(t.value)) r.texts[t.path] = w;
  }
  for (const c of colourEntries(cfg)) {
    const got = getPath(config, c.path);
    if (got !== c.value && colourValue.safeParse(c.value).success) r.colors[c.path] = c.value;
  }
  return r;
}

/** Safe parse for anything that arrives from storage, links or an LLM. */
export function parseRecipe(input: unknown): Recipe | null {
  const r = recipeSchema.safeParse(input);
  if (!r.success) return null;
  return cardConfigs[r.data.base] ? r.data : { ...r.data, base: "mehr" };
}

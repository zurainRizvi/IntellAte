import { z } from "zod";

/**
 * CardConfig is the single source of truth for one invitation.
 * The live demo, the order form, and the future card editor all read and
 * write this object; the engine renders whatever it describes. Nothing about a
 * specific couple, venue, or date may live in engine code.
 */

/** Bilingual text. Urdu is optional; the engine falls back to English. */
export const text = z.object({ en: z.string(), ur: z.string().optional() });
export type Text = z.infer<typeof text>;

export const eventKind = z.enum([
  "mehndi",
  "baraat",
  "waleema",
  "nikah",
  "dholki",
  "engagement",
  "aqiqah",
  "birthday",
  "anniversary",
  "opening",
  "handover",
  "gala",
]);
export type EventKind = z.infer<typeof eventKind>;

export const entranceKind = z.enum([
  "curtain", // drag the curtains aside
  "seal", // tap/hold to break a wax seal
  "jharoka", // touch & hold to swing carved shutters open
  "ribbon", // pull a ribbon to untie an envelope
  "scroll", // unroll a parchment scroll
  "lantern", // lift a lantern into the sky
  "petals", // tap to burst a bloom into petals
  "gate", // push heavy doors open
  "starfield", // scratch through a night sky of stars
]);
export type EntranceKind = z.infer<typeof entranceKind>;

export const motifKind = z.enum(["petals", "birds", "lanterns", "stars", "confetti", "leaves", "fireflies", "none"]);
export type MotifKind = z.infer<typeof motifKind>;

/** Outline of the save-the-date reveal (src/engine/noor/scratch.ts). */
export const scratchShape = z.enum([
  "tablet", // rounded tablet with a soft arched top (the original look)
  "arch", // pointed mehrab arch
  "circle", // round medallion / bangle
  "coin", // milled-edge coin
  "seal", // irregular wax-seal disc
  "scallop", // rosette with scalloped edge
  "hexagon", // lantern pane / tile
  "tile", // eight-point khatam star tile
  "heart",
  "ticket", // notched ticket with a perforated stub
  "envelope", // envelope with a flap
  "card", // key card
  "cloud",
]);
export type ScratchShape = z.infer<typeof scratchShape>;

/** How the guest uncovers the date. Every method also has the instant-reveal button. */
export const scratchMethod = z.enum([
  "scratch", // classic scratch foil
  "rub", // brush away petals / dust with a soft brush
  "frost", // wipe frosted glass clear
  "peel", // peel a sticker from its corner (drag, or tap to peel)
  "crack", // tap a seal until it cracks and shatters
  "slide", // slide to open (doors part, or the cover slides out)
]);
export type ScratchMethod = z.infer<typeof scratchMethod>;

/** Surface painted on the cover. Defaults follow the method. */
export const scratchTexture = z.enum([
  "foil",
  "glitter", // night sky with star dust
  "wax",
  "petals",
  "frost",
  "mirror", // mirror-work embroidery
  "brushed", // concentric brushed metal
  "confetti",
  "ink", // dark key card with a fine grid
  "deco", // black and gold art-deco rays
  "dust", // soft pastel bokeh
]);
export type ScratchTexture = z.infer<typeof scratchTexture>;

/**
 * Code-made motion scenes (src/engine/scenes). `video` means the card uses
 * video files from `media` and event looks instead of a code scene.
 */
export const sceneKind = z.enum([
  "video",
  "lineart-arch", // Mehr: gold-ink arch + calligraphic border stroking itself
  "kaleidoscope", // Dholak Raat: mirror-work kaleidoscope + truck-art bands
  "sketch-rings", // Kangan: rose-gold rings and bangles drawing themselves
  "papercut-mobile", // Pehli Kiran: paper-cut crib mobile at dawn
  "fireworks", // Jashn: neon fireworks over a skyline (canvas)
  "sketch-couple", // Chandi Saal: silver pencil "then & now" couple
  "blueprint", // Northbeam Opening: blueprint draws itself, then fills
  "isometric-house", // Northbeam Handover: house assembles block by block
]);
export type SceneKind = z.infer<typeof sceneKind>;

const flower = z.object({ primary: z.string(), secondary: z.string(), dark: z.string() });

/** Visual tokens for one event's pages (video card + schedule). */
export const eventLook = z.object({
  /** Schedule page background (any CSS background). */
  bg: z.string(),
  border: z.string(),
  accent: z.string(),
  soft: z.string(),
  flower,
  scheduleInk: z.string(),
  scheduleInkSoft: z.string(),
  scheduleAccent: z.string(),
  /** Full-bleed media for the event card. With no video the engine paints `backdrop`. */
  video: z.string().optional(),
  poster: z.string().optional(),
  /** CSS background used when there is no video (gradient, image url, or both). */
  backdrop: z.string(),
  freezeLastFrame: z.boolean().default(true),
  trimStart: z.number().default(0),
  zoomFrom: z.number().default(1),
  zoomTo: z.number().default(1),
  cardInk: z.string(),
  cardInkSoft: z.string(),
  cardAccent: z.string(),
  buttonBg: z.string(),
  buttonBorder: z.string(),
  buttonText: z.string(),
  scrim: z.string().default("transparent"),
  panelBg: z.string(),
  panelBorder: z.string(),
  /**
   * Solid colour of the event page around the media window and the info panel
   * (the panel paints `panelBg` on top of it). Defaults to `flower.dark` when
   * `cardInk` is light, else `soft`.
   */
  stage: z.string().optional(),
  /**
   * `window`: footage in a rounded window above the panel (default).
   * `film-first`: footage plays full screen for `filmHoldMs`, then a dark wash
   * and the solid details panel rise over it. Needs a video.
   */
  layout: z.enum(["window", "film-first"]).default("window"),
  filmHoldMs: z.number().int().min(1000).max(9000).default(3500),
});
export type EventLook = z.infer<typeof eventLook>;

export const scheduleItem = z.object({
  time: text,
  title: text,
  desc: text,
  /** Highlighted milestone (filled dot). */
  filled: z.boolean().default(false),
});
export type ScheduleItem = z.infer<typeof scheduleItem>;

export const cardEvent = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: eventKind,
  name: text,
  subtitle: text,
  /** ISO date (YYYY-MM-DD). */
  date: z.iso.date(),
  day: text,
  time: z.string(),
  venue: z.string(),
  address: z.string().default(""),
  city: z.string(),
  dressCode: text,
  message: text,
  /** Free-text Google Maps search query; never a personal address in demos. */
  mapQuery: z.string(),
  schedule: z.array(scheduleItem).default([]),
  look: eventLook,
});
export type CardEvent = z.infer<typeof cardEvent>;

export const layoutBlock = z.enum(["blessing", "scratch", "countdown", "events", "farewell"]);
export type LayoutBlock = z.infer<typeof layoutBlock>;
export const defaultLayoutOrder: LayoutBlock[] = ["blessing", "scratch", "countdown", "events", "farewell"];

export const cardColors = z.object({
  page: z.string(),
  pageDeep: z.string(),
  card: z.string(),
  cardSolid: z.string(),
  sand: z.string(),
  ink: z.string(),
  inkSoft: z.string(),
  muted: z.string(),
  gold: z.string(),
  goldSoft: z.string(),
  goldLine: z.string(),
  blush: z.string(),
  blushSoft: z.string(),
  blushDeep: z.string(),
  blushLine: z.string(),
  creamGlass: z.string(),
  white: z.string(),
});
export type CardColors = z.infer<typeof cardColors>;

export const cardConfig = z.object({
  /** Design this config belongs to (matches Design.slug in the catalogue). */
  design: z.string().regex(/^[a-z0-9-]+$/),
  /** Default language and whether the EN/UR switch is shown. */
  locale: z.object({ default: z.enum(["en", "ur"]).default("en"), bilingual: z.boolean().default(true) }),

  people: z.object({
    /** Displayed first (e.g. bride on bride's side, or the birthday person). */
    primary: text,
    /** Displayed second; omit for single-person or business cards. */
    secondary: text.optional(),
    /** Monogram, e.g. "AZ". */
    initials: z.string().max(4),
  }),
  /** The invite line shown over the opening, e.g. "Mr. & Mrs. … request the pleasure…". */
  host: z.object({ line: text, subline: text.optional(), families: text.optional() }),
  /** Short line under the names, e.g. "are getting married". */
  headline: text,
  monthYear: text,
  city: z.string(),
  countdownTarget: z.iso.datetime({ offset: true }),

  blessing: z
    .object({
      arabic: z.string(),
      translation: z.string(),
      verseArabic: z.string(),
      verseMeaning: text,
      verseReference: text,
      dua: text,
    })
    .nullable(),
  wording: z.object({ greeting: text, body: text }),

  events: z.array(cardEvent).min(1).max(6),

  look: z.object({
    colors: cardColors,
    fonts: z.object({ display: z.string(), body: z.string(), rtl: z.string().default("Amiri") }),
    radius: z.string().default("1.25rem"),
    shadow: z.string(),
    motif: motifKind,
    /** Signature visual: code scene, or "video" for footage-led cards. */
    scene: sceneKind.default("video"),
    /** 0–1 opacity of the dark/light scrim the engine puts under any text that overlaps media. */
    scrim: z.number().min(0).max(1).default(0.55),
    farewell: z.object({ bg: z.string(), border: z.string(), accent: z.string(), accentDeep: z.string(), flower }),
    rsvp: z.object({
      bg: z.string(),
      border: z.string(),
      ink: z.string(),
      inkSoft: z.string(),
      muted: z.string(),
      field: z.string(),
      fieldBorder: z.string(),
      accent: z.string(),
      accentSoft: z.string(),
    }),
    blessingFlower: flower,
    /** Backgrounds for the countdown and scratch pages (CSS background values). */
    countdownBg: z.string(),
    scratchBg: z.string(),
    /** Colour of the scratch-off foil. */
    scratchFoil: z.string(),
    /** Shape, reveal method and cover texture of the save-the-date reveal. */
    scratch: z
      .object({
        shape: scratchShape.default("tablet"),
        method: scratchMethod.default("scratch"),
        texture: scratchTexture.optional(),
        /** Cover colour; defaults to `scratchFoil`. */
        foil: z.string().optional(),
      })
      .prefault({}),
  }),

  entrance: z.object({ kind: entranceKind, tapLabel: text }),

  media: z.object({
    opening: z.object({ video: z.string(), poster: z.string() }).optional(),
    closing: z.object({ video: z.string(), poster: z.string() }).optional(),
    music: z.object({ src: z.string(), credit: z.string() }).optional(),
    /** Bump when re-encoding media so cached clients refetch. */
    version: z.string().default("1"),
  }),

  sections: z.object({
    blessing: z.boolean().default(true),
    scratch: z.boolean().default(true),
    countdown: z.boolean().default(true),
    schedule: z.boolean().default(true),
    farewell: z.boolean().default(true),
    rsvp: z.boolean().default(true),
  }),
  /** Page order between the opening and the closing, and where schedules sit. */
  layout: z
    .object({
      order: z.array(layoutBlock).min(1).max(5).default([...defaultLayoutOrder]),
      schedules: z.enum(["after-each", "together"]).default("after-each"),
    })
    .default({ order: [...defaultLayoutOrder], schedules: "after-each" }),
  rsvp: z.object({ deadline: z.iso.date(), maxGuests: z.number().int().min(1).max(50).default(10) }),
  share: z.object({ message: text }),
  /** Farewell note shown before the closing. */
  farewell: z.object({ title: text, body: text }),
});
export type CardConfig = z.infer<typeof cardConfig>;
export type CardConfigInput = z.input<typeof cardConfig>;

/** Pick the right language with English fallback. */
export function tx(value: Text | undefined, locale: "en" | "ur"): string {
  if (!value) return "";
  return (locale === "ur" ? value.ur : undefined) ?? value.en;
}

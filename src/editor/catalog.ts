import type { EntranceKind, EventKind, MotifKind, SceneKind } from "@/engine/schema";

/**
 * What the editor knows about the design system: the 15 catalogue designs as
 * starting "directions", house font pairs, scenes, entrances, motifs and music.
 * Every option here maps to something the Noor engine already renders.
 */

export type Mood =
  | "elegant"
  | "traditional"
  | "royal"
  | "dreamy"
  | "playful"
  | "bold"
  | "modern"
  | "calm"
  | "romantic"
  | "minimal"
  | "festive"
  | "corporate"
  | "spiritual"
  | "warm";

export const moods: Mood[] = ["elegant", "traditional", "royal", "dreamy", "playful", "bold", "modern", "calm", "romantic", "minimal", "festive", "corporate", "spiritual", "warm"];

export type Occasion = "wedding" | "nikah" | "mehndi" | "dholki" | "engagement" | "aqiqah" | "birthday" | "anniversary" | "corporate";

export const occasions: { id: Occasion; label: string; urdu: string; kinds: EventKind[]; hint: string }[] = [
  { id: "wedding", label: "Wedding", urdu: "شادی", kinds: ["mehndi", "baraat", "waleema"], hint: "Mehndi, Baraat and Walima" },
  { id: "nikah", label: "Nikah", urdu: "نکاح", kinds: ["nikah"], hint: "A sacred ceremony" },
  { id: "mehndi", label: "Mehndi", urdu: "مہندی", kinds: ["mehndi"], hint: "One colourful night" },
  { id: "dholki", label: "Dholki", urdu: "ڈھولکی", kinds: ["dholki"], hint: "Songs and dholak" },
  { id: "engagement", label: "Engagement", urdu: "منگنی", kinds: ["engagement"], hint: "Rings and roses" },
  { id: "aqiqah", label: "Aqiqah & baby", urdu: "عقیقہ", kinds: ["aqiqah"], hint: "Welcome the little one" },
  { id: "birthday", label: "Birthday", urdu: "سالگرہ", kinds: ["birthday"], hint: "Any age, any party" },
  { id: "anniversary", label: "Anniversary", urdu: "سالگرہ شادی", kinds: ["anniversary"], hint: "Years of us" },
  { id: "corporate", label: "Business event", urdu: "کاروباری تقریب", kinds: ["opening"], hint: "Openings, handovers, galas" },
];

export type Direction = {
  slug: string;
  title: string;
  /** One line a visitor understands. */
  blurb: string;
  occasions: Occasion[];
  moods: Mood[];
  /** Uses filmed footage (the studio makes a new film for a custom order). */
  footage: boolean;
  /** Light or dark page. */
  tone: "light" | "dark";
  /** Main hue (0–360) for colour matching. */
  hue: number;
};

export const directions: Direction[] = [
  { slug: "noor-e-safar", title: "Royal Miniature", blurb: "Mughal miniature films, ivory and vermilion", occasions: ["wedding"], moods: ["royal", "traditional", "elegant"], footage: true, tone: "light", hue: 30 },
  { slug: "sehra", title: "Crimson Procession", blurb: "A night procession in crimson and old gold", occasions: ["wedding", "nikah"], moods: ["royal", "traditional", "romantic"], footage: true, tone: "dark", hue: 10 },
  { slug: "rang-mahal", title: "Marigold Palace", blurb: "Claymation marigolds, emerald and cream", occasions: ["wedding", "mehndi", "dholki"], moods: ["festive", "playful", "warm"], footage: true, tone: "light", hue: 75 },
  { slug: "sitara", title: "Starlit Nights", blurb: "Hand-drawn night sky, midnight and silver", occasions: ["wedding", "nikah", "engagement"], moods: ["dreamy", "elegant", "calm"], footage: true, tone: "dark", hue: 255 },
  { slug: "gulnar", title: "Pomegranate Bloom", blurb: "Watercolour pomegranate blossoms", occasions: ["wedding", "engagement"], moods: ["romantic", "warm", "elegant"], footage: true, tone: "light", hue: 5 },
  { slug: "shaam", title: "Lantern Courtyard", blurb: "Paper-cut lantern courtyard, sage and amber", occasions: ["wedding", "nikah", "anniversary"], moods: ["calm", "warm", "minimal"], footage: true, tone: "light", hue: 130 },
  { slug: "mehr", title: "Golden Arch", blurb: "Gold-ink arch that draws itself", occasions: ["nikah", "wedding"], moods: ["spiritual", "elegant", "minimal", "calm"], footage: false, tone: "light", hue: 75 },
  { slug: "dholak-raat", title: "Mirror Work", blurb: "Mirror-work kaleidoscope and truck art", occasions: ["dholki", "mehndi", "birthday"], moods: ["festive", "playful", "bold"], footage: false, tone: "light", hue: 350 },
  { slug: "kangan", title: "Rose Gold", blurb: "Rose-gold rings and bangles sketching in", occasions: ["engagement", "anniversary", "nikah"], moods: ["romantic", "elegant"], footage: false, tone: "light", hue: 25 },
  { slug: "pehli-kiran", title: "First Light", blurb: "Paper-cut crib mobile at dawn", occasions: ["aqiqah", "birthday"], moods: ["calm", "playful", "warm"], footage: false, tone: "light", hue: 220 },
  { slug: "jashn", title: "Neon Skyline", blurb: "Neon fireworks over a skyline", occasions: ["birthday", "corporate", "dholki"], moods: ["bold", "festive", "modern", "playful"], footage: false, tone: "dark", hue: 320 },
  { slug: "chandi-saal", title: "Silver Jubilee", blurb: "Silver pencil sketch, then and now", occasions: ["anniversary", "engagement"], moods: ["romantic", "elegant", "calm"], footage: false, tone: "light", hue: 190 },
  { slug: "northbeam-opening", title: "Blueprint", blurb: "A blueprint that draws itself", occasions: ["corporate"], moods: ["corporate", "modern", "minimal"], footage: false, tone: "light", hue: 225 },
  { slug: "northbeam-handover", title: "Building Blocks", blurb: "A house that builds itself block by block", occasions: ["corporate", "birthday"], moods: ["corporate", "modern", "bold", "playful"], footage: false, tone: "light", hue: 30 },
  { slug: "northbeam-gala", title: "Art Deco Gala", blurb: "Art Deco gold stage and curtain", occasions: ["corporate", "anniversary", "birthday"], moods: ["corporate", "royal", "elegant", "bold"], footage: true, tone: "dark", hue: 50 },
];

export const directionBySlug = (slug: string) => directions.find((d) => d.slug === slug);

/** Font pairs: the 15 house pairs plus a few safe extras. Display faces are never repeated within a card. */
export const fontPairs: { id: string; display: string; body: string; moods: Mood[]; sample: string }[] = [
  { id: "cormorant-jost", display: "Cormorant Garamond", body: "Jost", moods: ["elegant", "traditional"], sample: "Classic serif" },
  { id: "playfair-mulish", display: "Playfair Display", body: "Mulish", moods: ["royal", "romantic"], sample: "High-contrast serif" },
  { id: "fraunces-bricolage", display: "Fraunces", body: "Bricolage Grotesque", moods: ["warm", "playful"], sample: "Soft, friendly serif" },
  { id: "italiana-jost", display: "Italiana", body: "Jost", moods: ["dreamy", "elegant", "minimal"], sample: "Airy, slender" },
  { id: "dmserif-lora", display: "DM Serif Display", body: "Lora", moods: ["romantic", "warm"], sample: "Bold bookish serif" },
  { id: "gilda-mulish", display: "Gilda Display", body: "Mulish", moods: ["calm", "minimal"], sample: "Quiet and graceful" },
  { id: "bodoni-manrope", display: "Bodoni Moda", body: "Manrope", moods: ["elegant", "spiritual", "minimal"], sample: "Fashion Didone" },
  { id: "abril-bricolage", display: "Abril Fatface", body: "Bricolage Grotesque", moods: ["festive", "bold", "playful"], sample: "Loud poster type" },
  { id: "pinyon-manrope", display: "Pinyon Script", body: "Manrope", moods: ["romantic", "elegant"], sample: "Hand script" },
  { id: "greatvibes-jost", display: "Great Vibes", body: "Jost", moods: ["romantic", "dreamy"], sample: "Flowing script" },
  { id: "fredoka-nunito", display: "Fredoka", body: "Nunito", moods: ["playful", "calm", "warm"], sample: "Rounded and gentle" },
  { id: "unbounded-space", display: "Unbounded", body: "Space Grotesk", moods: ["bold", "modern", "festive"], sample: "Wide and loud" },
  { id: "cinzel-lora", display: "Cinzel", body: "Lora", moods: ["royal", "traditional", "elegant"], sample: "Roman capitals" },
  { id: "marcellus-mulish", display: "Marcellus", body: "Mulish", moods: ["traditional", "calm", "spiritual"], sample: "Carved, timeless" },
  { id: "syne-manrope", display: "Syne", body: "Manrope", moods: ["modern", "corporate"], sample: "Contemporary sans" },
  { id: "archivo-black", display: "Archivo Black", body: "Archivo", moods: ["bold", "corporate", "modern"], sample: "Heavy grotesque" },
  { id: "poiret-josefin", display: "Poiret One", body: "Josefin Sans", moods: ["royal", "elegant", "corporate"], sample: "Art Deco" },
  { id: "lora-dmsans", display: "Lora", body: "DM Sans", moods: ["warm", "minimal", "calm"], sample: "Bookish and easy" },
];

/** Lower-cased font names the editor may set (all are in src/engine/noor/fonts.ts). */
export const knownFonts = new Set([...fontPairs.flatMap((p) => [p.display, p.body]), "DM Sans", "Amiri", "Noto Nastaliq Urdu"].map((n) => n.toLowerCase()));

export const scenes: { id: Exclude<SceneKind, "video">; label: string; blurb: string; moods: Mood[] }[] = [
  { id: "lineart-arch", label: "Gold-ink arch", blurb: "An arch and calligraphic border stroke themselves in", moods: ["spiritual", "elegant", "minimal", "traditional"] },
  { id: "kaleidoscope", label: "Mirror kaleidoscope", blurb: "Mirror-work and truck-art bands pulse to the beat", moods: ["festive", "playful", "bold"] },
  { id: "sketch-rings", label: "Rings & bangles", blurb: "Rings and bangles sketch themselves in rose gold", moods: ["romantic", "elegant"] },
  { id: "papercut-mobile", label: "Paper-cut mobile", blurb: "A crib mobile sways at dawn", moods: ["calm", "playful", "warm"] },
  { id: "fireworks", label: "Fireworks", blurb: "Fireworks burst over a skyline", moods: ["bold", "festive", "modern"] },
  { id: "sketch-couple", label: "Pencil couple", blurb: "A pencil-sketch couple, then and now", moods: ["romantic", "calm"] },
  { id: "blueprint", label: "Blueprint", blurb: "A plan draws itself, then fills in", moods: ["corporate", "modern", "minimal"] },
  { id: "isometric-house", label: "Building blocks", blurb: "A house assembles block by block", moods: ["corporate", "playful", "modern"] },
];

export const entrances: { id: EntranceKind; label: string; gesture: string; tap: { en: string; ur: string } }[] = [
  { id: "curtain", label: "Curtains", gesture: "Drag the curtains aside", tap: { en: "Draw the curtains", ur: "پردے ہٹائیں" } },
  { id: "seal", label: "Wax seal", gesture: "Press and hold to break the seal", tap: { en: "Press & hold to break the seal", ur: "مہر توڑنے کے لیے دبائے رکھیں" } },
  { id: "jharoka", label: "Jharoka shutters", gesture: "Hold to swing carved shutters open", tap: { en: "Touch & hold to open the jharoka", ur: "جھروکہ کھولنے کے لیے چھو کر تھامے رکھیں" } },
  { id: "ribbon", label: "Ribbon", gesture: "Pull the ribbon to untie it", tap: { en: "Pull the ribbon", ur: "ربن کھینچیں" } },
  { id: "scroll", label: "Scroll", gesture: "Unroll a parchment scroll", tap: { en: "Unroll the scroll", ur: "طومار کھولیں" } },
  { id: "lantern", label: "Lantern", gesture: "Swipe up to lift a lantern", tap: { en: "Swipe up to release the lantern", ur: "قندیل چھوڑنے کے لیے اوپر سوائپ کریں" } },
  { id: "petals", label: "Bloom", gesture: "Tap to burst a flower into petals", tap: { en: "Tap the flower", ur: "پھول کو چھوئیں" } },
  { id: "gate", label: "Doors", gesture: "Push heavy doors open", tap: { en: "Push the doors open", ur: "دروازے کھولیں" } },
  { id: "starfield", label: "Night sky", gesture: "Rub away a sky of stars", tap: { en: "Rub the sky to find us", ur: "ہمیں ڈھونڈنے کے لیے آسمان کو چھوئیں" } },
];

export const motifs: { id: MotifKind; label: string }[] = [
  { id: "none", label: "None" },
  { id: "petals", label: "Petals" },
  { id: "leaves", label: "Leaves" },
  { id: "birds", label: "Birds" },
  { id: "lanterns", label: "Lanterns" },
  { id: "stars", label: "Stars" },
  { id: "fireflies", label: "Fireflies" },
  { id: "confetti", label: "Confetti" },
];

/** The 15 original loops, by mood. Each lives at /cards/<slug>/music.m4a. */
export const musicTracks: { id: string; label: string; mood: string; moods: Mood[] }[] = [
  { id: "noor-e-safar", label: "Santoor & tanpura", mood: "Classical, unhurried", moods: ["traditional", "royal", "elegant"] },
  { id: "sehra", label: "Shehnai & dhol", mood: "Grand procession", moods: ["royal", "traditional", "festive"] },
  { id: "rang-mahal", label: "Bright dholak", mood: "Happy, dancing", moods: ["festive", "playful", "warm"] },
  { id: "sitara", label: "Dreamy bells", mood: "Night sky, gentle", moods: ["dreamy", "calm"] },
  { id: "gulnar", label: "Plucked strings", mood: "Warm and romantic", moods: ["romantic", "warm"] },
  { id: "shaam", label: "Slow guitar", mood: "Evening, quiet", moods: ["calm", "minimal"] },
  { id: "mehr", label: "Drone & soft bells", mood: "Prayerful", moods: ["spiritual", "calm", "minimal"] },
  { id: "dholak-raat", label: "Dholak & claps", mood: "Rooftop party", moods: ["festive", "playful", "bold"] },
  { id: "kangan", label: "Music box waltz", mood: "Sweet, delicate", moods: ["romantic", "elegant"] },
  { id: "pehli-kiran", label: "Glockenspiel lullaby", mood: "Soft, for little ones", moods: ["calm", "playful"] },
  { id: "jashn", label: "Synth pluck & kick", mood: "Party night", moods: ["bold", "modern", "festive"] },
  { id: "chandi-saal", label: "Piano waltz", mood: "Nostalgic", moods: ["romantic", "calm", "elegant"] },
  { id: "northbeam-opening", label: "Modern pulse", mood: "Clean, confident", moods: ["corporate", "modern", "minimal"] },
  { id: "northbeam-handover", label: "Acoustic plucks", mood: "Warm, welcoming", moods: ["warm", "corporate"] },
  { id: "northbeam-gala", label: "Deco swing", mood: "Black-tie evening", moods: ["royal", "corporate", "elegant"] },
];

/** Named colours a visitor might type, as hex (for "make it navy" or "emerald and gold"). */
export const namedColours: Record<string, string> = {
  red: "#B3261E", crimson: "#8E1B2C", maroon: "#6B1A26", burgundy: "#6E1A33", wine: "#6E1A33",
  pink: "#D9668F", blush: "#E7A4B4", rose: "#C25B7A", magenta: "#C2185B", fuchsia: "#C2185B",
  coral: "#E0705A", peach: "#F0A57E", orange: "#E2611B", rust: "#A2431E", terracotta: "#B65B3C",
  gold: "#B08A3E", golden: "#B08A3E", mustard: "#C9971A", yellow: "#E4B416", turmeric: "#E4A70F", marigold: "#E89B16",
  green: "#2E7D4F", emerald: "#145C43", sage: "#7C9474", olive: "#6B7A2F", mint: "#7BC4A4", teal: "#0E7C7B", jade: "#2C8C6E",
  blue: "#2F5D96", navy: "#16264C", "royal blue": "#2242A8", sky: "#6FA8DC", "powder blue": "#9CC0EA", turquoise: "#1C9AA0",
  purple: "#5E3B8C", lilac: "#B39DDB", lavender: "#A893CF", violet: "#6A3FA0", plum: "#5A2350", mauve: "#9E7189",
  brown: "#6E4B32", chocolate: "#4A2E21", beige: "#D9C7A7", ivory: "#F7F1E6", cream: "#F6EBD6", champagne: "#E7CF94",
  silver: "#AEB7C2", grey: "#8A8F98", gray: "#8A8F98", charcoal: "#2E3035", black: "#141414", white: "#F7F7F5",
  pastel: "#E9C7D3",
};

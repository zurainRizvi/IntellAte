import type { CardConfigInput, EventLook, ScheduleItem, SceneKind, Text } from "@/engine/schema";

/**
 * Small builders so every card file reads like a creative brief rather than a
 * wall of tokens. All people, venues and dates in /src/cards are fictional.
 */

export const t = (en: string, ur?: string): Text => (ur ? { en, ur } : { en });

export const slot = (time: [string, string], title: [string, string], desc: [string, string], filled = false): ScheduleItem => ({
  time: t(...time),
  title: t(...title),
  desc: t(...desc),
  filled,
});

export const days: Record<string, Text> = {
  monday: t("Monday", "پیر"),
  tuesday: t("Tuesday", "منگل"),
  wednesday: t("Wednesday", "بدھ"),
  thursday: t("Thursday", "جمعرات"),
  friday: t("Friday", "جمعہ"),
  saturday: t("Saturday", "ہفتہ"),
  sunday: t("Sunday", "اتوار"),
};

/** The Qur'anic blessing used on nikah/wedding cards (Surah Al-Furqan 25:74). */
export const furqanBlessing: NonNullable<CardConfigInput["blessing"]> = {
  arabic: "بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم",
  translation: "In the name of Allah, the Most Gracious, the Most Merciful",
  verseArabic: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
  verseMeaning: t(
    "Our Lord, grant us from among our spouses and offspring comfort to our eyes, and make us an example for the righteous.",
    "اے ہمارے رب! ہمیں ہماری بیویوں اور اولاد کی طرف سے آنکھوں کی ٹھنڈک عطا فرما، اور ہمیں پرہیزگاروں کا امام بنا دے۔",
  ),
  verseReference: t("Surah Al-Furqan · 25:74", "سورۃ الفرقان · ۲۵:۷۴"),
  dua: t(
    "May Allah bless this union with tranquillity, affection, mercy and a lifetime of companionship.",
    "اللہ اس بندھن کو سکون، محبت، رحمت اور عمر بھر کی رفاقت سے نوازے۔",
  ),
};

/** Blessing for a newborn (Bismillah + the supplication of Zakariya for righteous children). */
export const childBlessing: NonNullable<CardConfigInput["blessing"]> = {
  arabic: "بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم",
  translation: "In the name of Allah, the Most Gracious, the Most Merciful",
  verseArabic: "رَبِّ هَبْ لِي مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً ۖ إِنَّكَ سَمِيعُ الدُّعَاءِ",
  verseMeaning: t(
    "My Lord, grant me from Yourself a good offspring. Indeed, You are the Hearer of supplication.",
    "اے میرے رب! مجھے اپنی طرف سے پاکیزہ اولاد عطا فرما، بے شک تو دعا سننے والا ہے۔",
  ),
  verseReference: t("Surah Aal-e-Imran · 3:38", "سورۃ آلِ عمران · ۳:۳۸"),
  dua: t(
    "May Allah make this little one a coolness for our eyes and a light for everyone they meet.",
    "اللہ اس ننھی جان کو ہماری آنکھوں کی ٹھنڈک اور سب کے لیے روشنی بنائے۔",
  ),
};

type LookSeed = {
  /** Schedule page background: three stops, top to bottom. */
  cream: string;
  tint: string;
  deep: string;
  /** Text-grade accent: schedule times and the scratch tablet day (≥4.5:1 on `soft` and on the card's tablet). */
  accent: string;
  /** Solid timeline panel behind the schedule. */
  soft: string;
  flower: EventLook["flower"];
  /** Schedule ink on `soft`. */
  ink: string;
  inkSoft: string;
  /** Event-card info panel: light text on a dark stage, or dark text on a light stage. */
  over: "light" | "dark";
  /** Solid colour around the media window and under the info panel. */
  stage: string;
  /** Text-grade accent for the event card eyebrow and time (on the panel over `stage`). */
  cardAccent: string;
  /** Painted behind the media window, and in place of it when there is no footage or scene. */
  backdrop: string;
  video?: string;
  poster?: string;
  zoom?: [number, number];
  /** "film-first": the footage plays full screen, then the details rise over it. */
  layout?: EventLook["layout"];
  filmHoldMs?: number;
};

/** Builds a complete EventLook from a handful of colours. */
export function look(s: LookSeed): EventLook {
  const light = s.over === "light";
  return {
    bg: `linear-gradient(180deg, ${s.cream} 0%, ${s.tint} 55%, ${s.deep} 100%)`,
    border: `color-mix(in srgb, ${s.accent} 36%, transparent)`,
    accent: s.accent,
    soft: s.soft,
    flower: s.flower,
    scheduleInk: s.ink,
    scheduleInkSoft: s.inkSoft,
    scheduleAccent: s.accent,
    video: s.video,
    poster: s.poster,
    backdrop: s.backdrop,
    freezeLastFrame: true,
    trimStart: 0,
    zoomFrom: s.zoom?.[0] ?? 1,
    zoomTo: s.zoom?.[1] ?? 1,
    cardInk: light ? "#FFFFFF" : s.ink,
    cardInkSoft: light ? "rgba(255, 255, 255, 0.88)" : s.inkSoft,
    cardAccent: s.cardAccent,
    buttonBg: light ? "rgba(255, 255, 255, 0.12)" : "rgba(255, 255, 255, 0.7)",
    buttonBorder: light ? "rgba(255, 255, 255, 0.5)" : `color-mix(in srgb, ${s.ink} 32%, transparent)`,
    buttonText: light ? "#FFFFFF" : s.ink,
    scrim: "transparent",
    panelBg: light ? "rgba(8, 6, 10, 0.42)" : "rgba(255, 255, 255, 0.62)",
    panelBorder: light ? "rgba(255, 255, 255, 0.2)" : `color-mix(in srgb, ${s.accent} 28%, transparent)`,
    stage: s.stage,
    layout: s.layout ?? "window",
    filmHoldMs: s.filmHoldMs ?? 3500,
  };
}

/** Media lives in /public/cards/<design>/ and belongs to that design alone. */
export const media = (design: string) => (file: string) => `/cards/${design}/${file}`;

/** Each design ships its own original score at /cards/<design>/music.m4a. */
export const music = (design: string, credit: string) => ({ src: `/cards/${design}/music.m4a`, credit });

type PaletteSeed = {
  /** Page background (light paper tone or deep night tone). */
  page: string;
  pageDeep: string;
  ink: string;
  inkSoft: string;
  /** Small captions: must read on page and pageDeep (≥4.5:1). */
  muted: string;
  /** Text-grade metallic: ampersand, eyebrows, RSVP labels (≥4.5:1 on page and pageDeep). */
  gold: string;
  /** Bright metallic for hairlines, foil and ornaments only (never text). */
  metal: string;
  /** Text-grade secondary accent: countdown numbers and scratch eyebrows. */
  blush: string;
  /** Wash for the scratch tablet (kept close to the page tone). */
  blushSoft: string;
  blushDeep: string;
  /** Text-grade farewell accent. */
  farewellAccent: string;
  farewellDeep: string;
  /** Countdown/scratch page backgrounds (CSS gradients from the palette). */
  countdownBg: string;
  scratchBg: string;
  fonts: { display: string; body: string; rtl?: string };
  motif: CardConfigInput["look"]["motif"];
  blessingFlower: EventLook["flower"];
  scene?: SceneKind;
  /** Opacity of the scrim under text that overlaps footage or a scene. */
  scrim?: number;
  /** Save-the-date reveal: shape, method, texture (and optional cover colour). */
  scratch?: CardConfigInput["look"]["scratch"];
};

const a = (hex: string, alpha: number) => `color-mix(in srgb, ${hex} ${Math.round(alpha * 100)}%, transparent)`;

/** Builds a complete `look` block from a palette seed. */
export function palette(p: PaletteSeed): CardConfigInput["look"] {
  return {
    colors: {
      page: p.page,
      pageDeep: p.pageDeep,
      card: a(p.page, 0.94),
      cardSolid: p.page,
      sand: p.pageDeep,
      ink: p.ink,
      inkSoft: p.inkSoft,
      muted: p.muted,
      gold: p.gold,
      goldSoft: p.metal,
      goldLine: a(p.metal, 0.5),
      blush: p.blush,
      blushSoft: p.blushSoft,
      blushDeep: p.blushDeep,
      blushLine: a(p.blush, 0.4),
      creamGlass: a(p.page, 0.86),
      white: "#FFFFFF",
    },
    fonts: { display: p.fonts.display, body: p.fonts.body, rtl: p.fonts.rtl ?? "Amiri" },
    radius: "1.25rem",
    shadow: `0 18px 48px ${a(p.ink, 0.12)}`,
    motif: p.motif,
    scene: p.scene ?? "video",
    scrim: p.scrim ?? 0.6,
    farewell: {
      bg: `linear-gradient(180deg, ${p.page} 0%, ${p.pageDeep} 100%)`,
      border: a(p.farewellAccent, 0.32),
      accent: p.farewellAccent,
      accentDeep: p.farewellDeep,
      flower: { primary: p.metal, secondary: p.page, dark: p.farewellDeep },
    },
    rsvp: {
      // Near-solid: page to pageDeep, so labels never land on a pale metallic wash.
      bg: `linear-gradient(180deg, ${p.page} 0%, ${p.pageDeep} 100%)`,
      border: a(p.metal, 0.5),
      ink: p.ink,
      inkSoft: p.inkSoft,
      muted: p.muted,
      field: a(p.page, 0.86),
      fieldBorder: a(p.metal, 0.55),
      accent: p.gold,
      // Same depth as the accent so the submit label reads across the whole button.
      accentSoft: `color-mix(in srgb, ${p.gold} 82%, ${p.ink})`,
    },
    blessingFlower: p.blessingFlower,
    countdownBg: p.countdownBg,
    scratchBg: p.scratchBg,
    scratchFoil: p.metal,
    scratch: p.scratch,
  };
}

/** Standard section set; override per card. */
export const allSections = { blessing: true, scratch: true, countdown: true, schedule: true, farewell: true, rsvp: true };

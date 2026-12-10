import type { CardConfigInput, EventLook, ScheduleItem, Text } from "@/engine/schema";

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

/** Blessing for a newborn (Surah Al-Furqan opening Bismillah + dua for children). */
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
  /** Base hue colours for the schedule page. */
  cream: string;
  tint: string;
  deep: string;
  accent: string;
  soft: string;
  flower: EventLook["flower"];
  ink: string;
  inkSoft: string;
  /** Event-card overlay: light text on a dark scene, or dark text on a light scene. */
  over: "light" | "dark";
  cardAccent: string;
  backdrop: string;
  video?: string;
  poster?: string;
  zoom?: [number, number];
};

/** Builds a complete EventLook from a handful of colours. */
export function look(s: LookSeed): EventLook {
  const light = s.over === "light";
  return {
    bg: `linear-gradient(180deg, ${s.cream} 0%, ${s.tint} 55%, ${s.deep} 100%)`,
    border: `color-mix(in srgb, ${s.accent} 42%, transparent)`,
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
    cardInkSoft: light ? "rgba(255, 255, 255, 0.9)" : s.inkSoft,
    cardAccent: s.cardAccent,
    buttonBg: light ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 252, 247, 0.72)",
    buttonBorder: light ? "rgba(255, 255, 255, 0.55)" : `color-mix(in srgb, ${s.ink} 35%, transparent)`,
    buttonText: light ? "#FFFFFF" : s.ink,
    scrim: "transparent",
    panelBg: light ? "rgba(12, 8, 14, 0.46)" : "rgba(255, 250, 240, 0.48)",
    panelBorder: light ? "rgba(255, 255, 255, 0.22)" : `color-mix(in srgb, ${s.accent} 30%, transparent)`,
  };
}

/** Media lives in /public/cards/<design>/; shared art in /public/cards/_shared/. */
export const media = (design: string) => (file: string) => `/cards/${design}/${file}`;
export const shared = (file: string) => `/cards/_shared/${file}`;

export const calmMusic = {
  src: shared("calm-nasheed.mp3"),
  credit: "Calm nasheed instrumental",
};

type PaletteSeed = {
  /** Page background (light paper tone or deep night tone). */
  page: string;
  pageDeep: string;
  ink: string;
  inkSoft: string;
  muted: string;
  /** Metallic / hero accent (gold, silver, copper…). */
  gold: string;
  goldSoft: string;
  /** Secondary accent (blush, rose, emerald…). */
  blush: string;
  blushSoft: string;
  blushDeep: string;
  /** Farewell + RSVP accent. */
  farewellAccent: string;
  farewellDeep: string;
  /** Countdown/scratch page backgrounds (CSS background values). */
  countdownBg: string;
  scratchBg: string;
  fonts: { display: string; body: string; rtl?: string };
  motif: CardConfigInput["look"]["motif"];
  blessingFlower: EventLook["flower"];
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
      goldSoft: p.goldSoft,
      goldLine: a(p.gold, 0.45),
      blush: p.blush,
      blushSoft: p.blushSoft,
      blushDeep: p.blushDeep,
      blushLine: a(p.blush, 0.48),
      creamGlass: a(p.page, 0.82),
      white: "#FFFFFF",
    },
    fonts: { display: p.fonts.display, body: p.fonts.body, rtl: p.fonts.rtl ?? "Amiri" },
    radius: "1.25rem",
    shadow: `0 18px 48px ${a(p.ink, 0.12)}`,
    motif: p.motif,
    farewell: {
      bg: `linear-gradient(180deg, ${p.page} 0%, ${p.pageDeep} 60%, ${a(p.farewellAccent, 0.28)} 100%)`,
      border: a(p.farewellAccent, 0.38),
      accent: p.farewellAccent,
      accentDeep: p.farewellDeep,
      flower: { primary: p.farewellAccent, secondary: "#FFFFFF", dark: p.farewellDeep },
    },
    rsvp: {
      bg: `linear-gradient(180deg, ${p.page} 0%, ${p.pageDeep} 48%, ${a(p.gold, 0.4)} 100%)`,
      border: a(p.gold, 0.48),
      ink: p.ink,
      inkSoft: p.inkSoft,
      muted: p.muted,
      field: a(p.page, 0.78),
      fieldBorder: a(p.gold, 0.42),
      accent: p.gold,
      accentSoft: p.goldSoft,
    },
    blessingFlower: p.blessingFlower,
    countdownBg: p.countdownBg,
    scratchBg: p.scratchBg,
    scratchFoil: p.gold,
  };
}

/** Standard section set; override per card. */
export const allSections = { blessing: true, scratch: true, countdown: true, schedule: true, farewell: true, rsvp: true };

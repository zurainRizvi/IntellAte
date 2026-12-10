import { cardConfig } from "@/engine/schema";
import { allSections, days, furqanBlessing, look, media, music, palette, slot, t } from "./kit";

const m = media("sehra");

/**
 * Sehra — a single, regal Baraat night from the bride's side.
 * Crimson, old gold and ivory panels; a lantern-lit procession on film.
 * Everything below is fictional sample content.
 */
export const sehra = cardConfig.parse({
  design: "sehra",
  locale: { default: "en", bilingual: true },
  people: { primary: t("Anaya", "انایہ"), secondary: t("Haris", "حارث"), initials: "AH" },
  host: {
    line: t("Mr. & Mrs. Khurram Baig", "جناب و بیگم خرم بیگ"),
    subline: t(
      "request the honour of your presence at the Baraat of their daughter",
      "اپنی صاحبزادی کی بارات میں آپ کی شرکت کو باعثِ عزت سمجھیں گے",
    ),
    families: t("With the blessings of both families", "دونوں خاندانوں کی دعاؤں کے ساتھ"),
  },
  headline: t("One night in crimson and gold", "سرخ و سنہری ایک رات"),
  monthYear: t("December 2027", "دسمبر ۲۰۲۷"),
  city: "Karachi",
  countdownTarget: "2027-12-11T19:30:00+05:00",
  blessing: furqanBlessing,
  wording: {
    greeting: t("Assalam-o-Alaikum", "السلام علیکم"),
    body: t(
      "With grateful hearts, we invite you to stand beside us as our daughter Anaya sets out on her new life with Haris.",
      "شکرگزار دلوں کے ساتھ ہم آپ کو دعوت دیتے ہیں کہ ہماری بیٹی انایہ کے حارث کے ساتھ نئی زندگی کے آغاز پر ہمارے ساتھ ہوں۔",
    ),
  },
  events: [
    {
      id: "baraat",
      kind: "baraat",
      name: t("Baraat", "بارات"),
      subtitle: t("The Lantern Procession", "قندیلوں کا جلوس"),
      date: "2027-12-11",
      day: days.saturday,
      time: "7:30 – 11:30 PM",
      venue: "Marjaan Grand Ballroom",
      address: "Shahrah-e-Faisal",
      city: "Karachi",
      dressCode: t("Regal formal · crimson, gold & ivory", "شاہانہ رسمی · سرخ، سنہری اور ہاتھی دانت"),
      message: t(
        "The drums will sound, the lanterns will glow, and two families will become one.",
        "ڈھول بجیں گے، قندیلیں جگمگائیں گی، اور دو خاندان ایک ہو جائیں گے۔",
      ),
      mapQuery: "Shahrah-e-Faisal Karachi",
      schedule: [
        slot(["07:30 PM", "شام ۷:۳۰"], ["Guests Arrive", "مہمانوں کی آمد"], ["Rose sherbet and a lantern-lit welcome", "گلاب کا شربت اور قندیلوں سے استقبال"]),
        slot(["08:15 PM", "رات ۸:۱۵"], ["The Baraat Arrives", "بارات کی آمد"], ["Dhol, shehnai and a shower of petals", "ڈھول، شہنائی اور پھولوں کی برسات"], true),
        slot(["09:00 PM", "رات ۹:۰۰"], ["Doodh Pilai", "دودھ پلائی"], ["Playful traditions between the families", "دونوں خاندانوں کی دلچسپ رسمیں"]),
        slot(["09:45 PM", "رات ۹:۴۵"], ["Dinner", "عشائیہ"], ["A Karachi feast, served royally", "شاہانہ انداز میں کراچی کی دعوت"]),
        slot(["11:00 PM", "رات ۱۱:۰۰"], ["Rukhsati", "رخصتی"], ["Duas and a tender farewell", "دعاؤں کے سائے میں رخصتی"], true),
      ],
      look: look({
        cream: "#FFF6F2",
        tint: "#F8DDD6",
        deep: "#EDB9AE",
        accent: "#8E1424",
        soft: "#FBE6E0",
        flower: { primary: "#B4232F", secondary: "#F6DDB0", dark: "#4A0812" },
        ink: "#2A0A10",
        inkSoft: "#5A1E26",
        over: "light",
        stage: "#3A0710",
        cardAccent: "#E9C77F",
        backdrop: "radial-gradient(ellipse at 50% 30%, #8E1A26 0%, #4A0A12 55%, #22040A 100%)",
        video: m("baraat.mp4"),
        layout: "film-first",
        poster: m("baraat-poster.jpg"),
        zoom: [1, 1.06],
      }),
    },
  ],
  look: palette({
    page: "#FBF4EA",
    pageDeep: "#F1E1CB",
    ink: "#2A0A10",
    inkSoft: "#5A1E26",
    muted: "#6A4640",
    gold: "#7A5718",
    metal: "#D4AE66",
    blush: "#8E1424",
    blushSoft: "#F3D3CF",
    blushDeep: "#6E0F1C",
    farewellAccent: "#6E0F1C",
    farewellDeep: "#4A0812",
    countdownBg: "radial-gradient(ellipse at 50% 0%, #FFFAF2 0%, #FBF4EA 50%, #F1E1CB 100%)",
    scratchBg: "linear-gradient(180deg, #FBF4EA 0%, #EFD7C0 100%)",
    scratch: { shape: "seal", method: "crack", texture: "wax", foil: "#8E1424" },
    fonts: { display: "Playfair Display", body: "Mulish" },
    motif: "petals",
    blessingFlower: { primary: "#8E1424", secondary: "#F6DDB0", dark: "#4A0812" },
    scrim: 0.6,
  }),
  entrance: { kind: "seal", tapLabel: t("Press & hold to break the seal", "مہر توڑنے کے لیے دبائے رکھیں") },
  media: {
    opening: { video: m("opening.mp4"), poster: m("opening-poster.jpg") },
    closing: { video: m("closing.mp4"), poster: m("closing-poster.jpg") },
    music: music("sehra", "Original score · shehnai pad over a dhol pulse"),
    version: "2",
  },
  sections: allSections,
  rsvp: { deadline: "2027-11-27", maxGuests: 8 },
  share: {
    message: t(
      "You are invited to the Baraat of Anaya & Haris · Karachi, Saturday 11 December 2027.",
      "انایہ اور حارث کی بارات میں آپ مدعو ہیں · کراچی، ہفتہ ۱۱ دسمبر ۲۰۲۷۔",
    ),
  },
  farewell: {
    title: t("Until the drums play", "ڈھول بجنے تک"),
    body: t(
      "Your duas will travel with our daughter into her new home. Thank you for being part of her night.",
      "آپ کی دعائیں ہماری بیٹی کے ساتھ اس کے نئے گھر تک جائیں گی۔ اس رات کا حصہ بننے کا شکریہ۔",
    ),
  },
});

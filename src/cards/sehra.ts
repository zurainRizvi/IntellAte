import { cardConfig } from "@/engine/schema";
import { allSections, calmMusic, days, furqanBlessing, look, media, palette, slot, t } from "./kit";

const m = media("sehra");

/**
 * Sehra — a single, regal Baraat night from the bride's side.
 * Crimson and old gold; the guest breaks a wax seal to enter.
 */
export const sehra = cardConfig.parse({
  design: "sehra",
  locale: { default: "en", bilingual: true },
  people: { primary: t("Mehreen", "مہرین"), secondary: t("Daniyal", "دانیال"), initials: "MD" },
  host: {
    line: t("Mr. & Mrs. Tariq Mahmood", "جناب و بیگم طارق محمود"),
    subline: t(
      "Request the honour of your presence at the Baraat of their daughter",
      "اپنی بیٹی کی بارات میں آپ کی شرکت کو باعثِ عزت سمجھیں گے",
    ),
    families: t("With the blessings of both families", "دونوں خاندانوں کی دعاؤں کے ساتھ"),
  },
  headline: t("One night, a lifetime of red and gold", "ایک رات، سرخ و سنہری عمر بھر کا ساتھ"),
  monthYear: t("December 2027", "دسمبر ۲۰۲۷"),
  city: "Karachi",
  countdownTarget: "2027-12-11T19:30:00+05:00",
  blessing: furqanBlessing,
  wording: {
    greeting: t("Assalam-o-Alaikum", "السلام علیکم"),
    body: t(
      "With hearts full of gratitude, we invite you to walk with us as our daughter begins her new journey.",
      "شکرگزار دلوں کے ساتھ ہم آپ کو مدعو کرتے ہیں کہ ہماری بیٹی کے نئے سفر کے آغاز میں ہمارے ساتھ ہوں۔",
    ),
  },
  events: [
    {
      id: "baraat",
      kind: "baraat",
      name: t("Baraat", "بارات"),
      subtitle: t("The Crimson Procession", "سرخ جلوس"),
      date: "2027-12-11",
      day: days.saturday,
      time: "7:30 – 11:00 PM",
      venue: "Al-Noor Grand Ballroom",
      address: "Crystal Hall",
      city: "Karachi",
      dressCode: t("Regal Formal · reds, golds, ivory", "شاہانہ رسمی · سرخ، سنہری، ہاتھی دانت"),
      message: t(
        "The drums will sound, the petals will fall, and two families will become one.",
        "ڈھول بجیں گے، پھول برسیں گے، اور دو خاندان ایک ہو جائیں گے۔",
      ),
      mapQuery: "Karachi Pakistan",
      schedule: [
        slot(["07:30 PM", "شام ۷:۳۰"], ["Guests Arrive", "مہمانوں کی آمد"], ["Rose-water welcome & sherbet", "عرقِ گلاب اور شربت سے استقبال"]),
        slot(["08:15 PM", "رات ۸:۱۵"], ["Baraat Arrives", "بارات کی آمد"], ["Dhol, shehnai and a shower of petals", "ڈھول، شہنائی اور پھولوں کی بارش"], true),
        slot(["08:45 PM", "رات ۸:۴۵"], ["Doodh Pilai & Joota Chupai", "دودھ پلائی اور جوتا چھپائی"], ["Playful family traditions", "خاندانی رسمیں اور ہنسی مذاق"]),
        slot(["09:30 PM", "رات ۹:۳۰"], ["Dinner", "عشائیہ"], ["A royal Karachi feast", "کراچی کی شاہی دعوت"]),
        slot(["10:45 PM", "رات ۱۰:۴۵"], ["Rukhsati", "رخصتی"], ["Duas, tears and a fond farewell", "دعائیں، آنسو اور الوداع"], true),
      ],
      look: look({
        cream: "#FFF6F2",
        tint: "#FBDCD5",
        deep: "#EFB3A8",
        accent: "#A8202F",
        soft: "#FBE3DE",
        flower: { primary: "#B4232F", secondary: "#F6D7A4", dark: "#6E0F18" },
        ink: "#3A0D12",
        inkSoft: "#6B2A30",
        over: "light",
        cardAccent: "#F2CF7A",
        backdrop: "radial-gradient(ellipse at 50% 30%, #8E1A26 0%, #4A0A12 55%, #22040A 100%)",
        video: m("baraat.mp4"),
        poster: m("baraat.jpg"),
        zoom: [1, 1.06],
      }),
    },
  ],
  look: palette({
    page: "#FBF3EA",
    pageDeep: "#F2E1CC",
    ink: "#2E0B10",
    inkSoft: "#5A2128",
    muted: "#8A5E58",
    gold: "#B8892F",
    goldSoft: "#E3C27A",
    blush: "#A8202F",
    blushSoft: "#E7A9A9",
    blushDeep: "#7A1220",
    farewellAccent: "#A8202F",
    farewellDeep: "#6E0F18",
    countdownBg: "radial-gradient(ellipse at 50% 0%, #F7DDB0 0%, #FBF3EA 55%)",
    scratchBg: "linear-gradient(180deg, #FBF3EA, #F1D6B4)",
    fonts: { display: "Cinzel", body: "Mulish" },
    motif: "petals",
    blessingFlower: { primary: "#A8202F", secondary: "#F6D7A4", dark: "#6E0F18" },
  }),
  entrance: { kind: "seal", tapLabel: t("Press & hold to break the seal", "مہر توڑنے کے لیے دبائے رکھیں") },
  media: {
    opening: { video: m("opening.mp4"), poster: m("opening.jpg") },
    closing: { video: m("closing.mp4"), poster: m("closing.jpg") },
    music: calmMusic,
    version: "1",
  },
  sections: allSections,
  rsvp: { deadline: "2027-11-25", maxGuests: 8 },
  share: {
    message: t("You are invited to the Baraat of Mehreen & Daniyal · Karachi, December 2027.", "مہرین اور دانیال کی بارات میں آپ مدعو ہیں · کراچی، دسمبر ۲۰۲۷۔"),
  },
  farewell: {
    title: t("Until the drums play", "ڈھول بجنے تک"),
    body: t("Your duas will walk with our daughter into her new home.", "آپ کی دعائیں ہماری بیٹی کے نئے گھر تک ساتھ جائیں گی۔"),
  },
});

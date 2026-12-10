import { cardConfig } from "@/engine/schema";
import { calmMusic, days, furqanBlessing, look, media, palette, slot, t } from "./kit";

const m = media("shaam");

/**
 * Shaam — an intimate Walima evening, sage and pearl. A single lantern
 * rises from the guest's thumb to open it. Small guest list by design.
 */
export const shaam = cardConfig.parse({
  design: "shaam",
  locale: { default: "en", bilingual: true },
  people: { primary: t("Umar", "عمر"), secondary: t("Hania", "ہانیہ"), initials: "UH" },
  host: {
    line: t("Dr. & Mrs. Kamran Aziz", "ڈاکٹر و بیگم کامران عزیز"),
    subline: t("Invite you to an evening of thanks for the marriage of their son", "اپنے بیٹے کی شادی کی خوشی میں شکرانے کی شام میں مدعو کرتے ہیں"),
  },
  headline: t("A quiet evening, a lifetime of light", "ایک پُرسکون شام، عمر بھر کی روشنی"),
  monthYear: t("April 2028", "اپریل ۲۰۲۸"),
  city: "Peshawar",
  countdownTarget: "2028-04-15T19:30:00+05:00",
  blessing: furqanBlessing,
  wording: {
    greeting: t("Assalam-o-Alaikum", "السلام علیکم"),
    body: t(
      "A small gathering of the people we love most. It would not be complete without you.",
      "ہمارے سب سے عزیز لوگوں کی ایک چھوٹی سی محفل۔ آپ کے بغیر مکمل نہیں ہوگی۔",
    ),
  },
  events: [
    {
      id: "waleema",
      kind: "waleema",
      name: t("Walima", "ولیمہ"),
      subtitle: t("An Evening in Sage", "سبزی مائل شام"),
      date: "2028-04-15",
      day: days.saturday,
      time: "7:30 – 10:30 PM",
      venue: "The Olive Courtyard",
      address: "Lantern Garden",
      city: "Peshawar",
      dressCode: t("Understated elegance · sage, pearl, cream", "سادہ نفاست · سبزی مائل، موتیا، کریمی"),
      message: t("Lanterns, a long table, and the people we love.", "فانوس، ایک لمبی میز، اور ہمارے پیارے۔"),
      mapQuery: "Peshawar Pakistan",
      schedule: [
        slot(["07:30 PM", "شام ۷:۳۰"], ["Lanterns Lit", "فانوس روشن"], ["Kahwa and dates on arrival", "آمد پر قہوہ اور کھجوریں"]),
        slot(["08:15 PM", "رات ۸:۱۵"], ["The Couple Arrives", "جوڑے کی آمد"], ["A walk through the lantern garden", "فانوسوں کے باغ سے گزرتے"], true),
        slot(["09:00 PM", "رات ۹:۰۰"], ["Long-table Dinner", "لمبی میز پر عشائیہ"], ["Peshawari chapli and namkeen", "پشاوری چپلی اور نمکین"]),
        slot(["10:00 PM", "رات ۱۰:۰۰"], ["Lantern Release", "فانوس چھوڑنا"], ["Make a wish with us", "ہمارے ساتھ دعا کریں"], true),
      ],
      look: look({
        cream: "#F6F9F4",
        tint: "#E2ECDD",
        deep: "#C7D9C0",
        accent: "#6E8F66",
        soft: "#E9F1E5",
        flower: { primary: "#8BAA82", secondary: "#FFFDF6", dark: "#4E6B47" },
        ink: "#1F2B1C",
        inkSoft: "#465643",
        over: "light",
        cardAccent: "#F3E3B2",
        backdrop: "linear-gradient(180deg, #4E6B47 0%, #2A3A27 60%, #141C12 100%)",
        video: m("waleema.mp4"),
        poster: m("waleema.jpg"),
        zoom: [1.02, 1.1],
      }),
    },
  ],
  look: palette({
    page: "#F5F4EC",
    pageDeep: "#E7E8DA",
    ink: "#1F2A1D",
    inkSoft: "#455443",
    muted: "#7C8676",
    gold: "#A9A27E",
    goldSoft: "#DCD6B4",
    blush: "#6E8F66",
    blushSoft: "#C7D9C0",
    blushDeep: "#4E6B47",
    farewellAccent: "#6E8F66",
    farewellDeep: "#4E6B47",
    countdownBg: "linear-gradient(180deg, #F5F4EC 0%, #E2ECDD 100%)",
    scratchBg: "radial-gradient(ellipse at 50% 40%, #FFFDF6, #E2ECDD)",
    fonts: { display: "Gilda Display", body: "Mulish" },
    motif: "lanterns",
    blessingFlower: { primary: "#6E8F66", secondary: "#FFFFFF", dark: "#4E6B47" },
  }),
  entrance: { kind: "lantern", tapLabel: t("Swipe up to release the lantern", "فانوس چھوڑنے کے لیے اوپر سوائپ کریں") },
  media: {
    opening: { video: m("opening.mp4"), poster: m("opening.jpg") },
    music: calmMusic,
    version: "1",
  },
  sections: { blessing: true, scratch: true, countdown: true, schedule: true, farewell: true, rsvp: true },
  rsvp: { deadline: "2028-04-01", maxGuests: 4 },
  share: {
    message: t("Umar & Hania's Walima · an evening of lanterns · Peshawar, April 2028.", "عمر اور ہانیہ کا ولیمہ · فانوسوں کی شام · پشاور، اپریل ۲۰۲۸۔"),
  },
  farewell: {
    title: t("Thank you for the light", "روشنی کا شکریہ"),
    body: t("Small rooms, big hearts. We'll save you a seat.", "چھوٹی محفل، بڑے دل۔ آپ کی نشست محفوظ ہے۔"),
  },
});

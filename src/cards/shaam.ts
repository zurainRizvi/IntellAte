import { cardConfig } from "@/engine/schema";
import { allSections, days, furqanBlessing, look, media, music, palette, slot, t } from "./kit";

const m = media("shaam");

/**
 * Shaam — an intimate Walima evening in sage, pearl and lamp amber, with a
 * layered paper-cut lantern courtyard on film. Small guest list by design.
 * Everything below is fictional sample content.
 */
export const shaam = cardConfig.parse({
  design: "shaam",
  locale: { default: "en", bilingual: true },
  people: { primary: t("Usman", "عثمان"), secondary: t("Laraib", "لاریب"), initials: "UL" },
  host: {
    line: t("Mr. & Mrs. Jahanzeb Khan", "جناب و بیگم جہانزیب خان"),
    subline: t(
      "invite you to an evening of thanks for the marriage of their son",
      "اپنے صاحبزادے کی شادی کی خوشی میں شکرانے کی ایک شام میں آپ کو مدعو کرتے ہیں",
    ),
    families: t("A small gathering, by heart", "دل سے سجی ایک چھوٹی سی محفل"),
  },
  headline: t("A quiet evening, a lifetime of light", "ایک پُرسکون شام، عمر بھر کی روشنی"),
  monthYear: t("April 2027", "اپریل ۲۰۲۷"),
  city: "Peshawar",
  countdownTarget: "2027-04-18T19:30:00+05:00",
  blessing: furqanBlessing,
  wording: {
    greeting: t("Assalam-o-Alaikum", "السلام علیکم"),
    body: t(
      "A small gathering of the people we love most, in a courtyard of lanterns. It would not be complete without you.",
      "قندیلوں سے سجے آنگن میں ہمارے سب سے عزیز لوگوں کی ایک چھوٹی سی محفل۔ آپ کے بغیر یہ ادھوری رہے گی۔",
    ),
  },
  events: [
    {
      id: "waleema",
      kind: "waleema",
      name: t("Walima", "ولیمہ"),
      subtitle: t("The Lantern Courtyard", "قندیلوں کا آنگن"),
      date: "2027-04-18",
      day: days.sunday,
      time: "7:30 – 10:30 PM",
      venue: "Chiragh Courtyard",
      address: "University Road",
      city: "Peshawar",
      dressCode: t("Understated elegance · sage, pearl & cream", "سادہ نفاست · زیتونی، موتیا اور کریمی"),
      message: t(
        "Lanterns overhead, a long table below, and everyone we hold dear around it.",
        "اوپر قندیلیں، نیچے ایک طویل دسترخوان، اور اس کے گرد ہمارے سب پیارے۔",
      ),
      mapQuery: "University Road Peshawar",
      schedule: [
        slot(["07:30 PM", "شام ۷:۳۰"], ["Lanterns Lit", "قندیلیں روشن"], ["Kahwa and dates on arrival", "آمد پر قہوہ اور کھجوریں"]),
        slot(["08:15 PM", "رات ۸:۱۵"], ["The Couple Arrives", "دولہا دلہن کی آمد"], ["A walk through the lantern courtyard", "قندیلوں کے آنگن سے گزرتے ہوئے"], true),
        slot(["09:00 PM", "رات ۹:۰۰"], ["Long-table Dinner", "طویل دسترخوان پر عشائیہ"], ["Peshawari namkeen and chapli kebab", "پشاوری نمکین اور چپلی کباب"]),
        slot(["10:00 PM", "رات ۱۰:۰۰"], ["Green Tea & Duas", "سبز چائے اور دعائیں"], ["A quiet close to the evening", "شام کا پُرسکون اختتام"]),
      ],
      look: look({
        cream: "#F7F8F2",
        tint: "#E8EDE0",
        deep: "#D3DDC8",
        accent: "#7A4E0C",
        soft: "#EEF1E6",
        flower: { primary: "#E0A84A", secondary: "#F4F2EA", dark: "#26301F" },
        ink: "#1E2A1C",
        inkSoft: "#3C4A38",
        over: "light",
        stage: "#26301F",
        cardAccent: "#F0C474",
        backdrop: "linear-gradient(180deg, #4A5E43 0%, #1E2818 100%)",
        video: m("waleema.mp4"),
        poster: m("waleema-poster.jpg"),
        zoom: [1.02, 1.08],
      }),
    },
  ],
  look: palette({
    page: "#F4F2EA",
    pageDeep: "#E6E6D8",
    ink: "#1E2A1C",
    inkSoft: "#3C4A38",
    muted: "#525E4B",
    gold: "#7A4E0C",
    metal: "#E0A84A",
    blush: "#46603F",
    blushSoft: "#DCE5D3",
    blushDeep: "#3A5236",
    farewellAccent: "#46603F",
    farewellDeep: "#2E4229",
    countdownBg: "linear-gradient(180deg, #F4F2EA 0%, #E6E6D8 100%)",
    scratchBg: "radial-gradient(ellipse at 50% 40%, #FBF8EE 0%, #E2E8D8 100%)",
    scratch: { shape: "hexagon", method: "frost", texture: "frost" },
    fonts: { display: "Gilda Display", body: "Mulish" },
    motif: "lanterns",
    blessingFlower: { primary: "#6F8A6A", secondary: "#F4F2EA", dark: "#3A5236" },
    scrim: 0.6,
  }),
  entrance: { kind: "lantern", tapLabel: t("Swipe up to release the lantern", "قندیل چھوڑنے کے لیے اوپر سوائپ کریں") },
  media: {
    opening: { video: m("opening.mp4"), poster: m("opening-poster.jpg") },
    music: music("shaam", "Original score · slow plucked strings over a warm pad"),
    version: "2",
  },
  sections: allSections,
  rsvp: { deadline: "2027-04-08", maxGuests: 4 },
  share: {
    message: t(
      "Usman & Laraib's Walima · an evening of lanterns · Peshawar, Sunday 18 April 2027.",
      "عثمان اور لاریب کا ولیمہ · قندیلوں کی شام · پشاور، اتوار ۱۸ اپریل ۲۰۲۷۔",
    ),
  },
  farewell: {
    title: t("Thank you for the light", "روشنی کا شکریہ"),
    body: t(
      "Small room, full hearts. A seat at our table is saved for you.",
      "چھوٹی محفل، بھرے دل۔ ہمارے دسترخوان پر آپ کی نشست محفوظ ہے۔",
    ),
  },
});

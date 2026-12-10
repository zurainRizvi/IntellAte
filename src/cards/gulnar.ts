import { cardConfig } from "@/engine/schema";
import { allSections, days, furqanBlessing, look, media, music, palette, slot, t } from "./kit";

const m = media("gulnar");

/**
 * Gulnar — pomegranate blossom. Baraat and Walima from the groom's side:
 * pomegranate, blush and leaf green, with watercolour blossoms opening on film.
 * Everything below is fictional sample content.
 */
export const gulnar = cardConfig.parse({
  design: "gulnar",
  locale: { default: "en", bilingual: true },
  people: { primary: t("Hamza", "حمزہ"), secondary: t("Minahil", "مناہل"), initials: "HM" },
  host: {
    line: t("Mr. & Mrs. Adeel Chaudhry", "جناب و بیگم عدیل چوہدری"),
    subline: t(
      "request the pleasure of your company at the wedding of their son",
      "اپنے صاحبزادے کی شادی میں آپ کی شرکت کے متمنی ہیں",
    ),
    families: t("With love from both families", "دونوں خاندانوں کی محبت کے ساتھ"),
  },
  headline: t("In bloom, together", "ساتھ ساتھ کھلتے ہوئے"),
  monthYear: t("March 2027", "مارچ ۲۰۲۷"),
  city: "Faisalabad",
  countdownTarget: "2027-03-25T19:00:00+05:00",
  blessing: furqanBlessing,
  wording: {
    greeting: t("Assalam-o-Alaikum", "السلام علیکم"),
    body: t(
      "Spring has arrived and the pomegranate trees are in flower. Please join us as Hamza and Minahil begin their life together.",
      "بہار آ گئی ہے اور انار کے درخت پھولوں سے لد گئے ہیں۔ حمزہ اور مناہل کی نئی زندگی کے آغاز پر ہمارے ساتھ شامل ہوں۔",
    ),
  },
  events: [
    {
      id: "baraat",
      kind: "baraat",
      name: t("Baraat", "بارات"),
      subtitle: t("The Blossom Road", "پھولوں کی راہ"),
      date: "2027-03-25",
      day: days.thursday,
      time: "7:00 – 10:30 PM",
      venue: "Gulnar Gardens Marquee",
      address: "Canal Road",
      city: "Faisalabad",
      dressCode: t("Formal · pomegranate, blush & gold", "رسمی · اناری، گلابی اور سنہری"),
      message: t(
        "We set out with drums and garlands to bring Minahil home.",
        "ہم ڈھول اور ہاروں کے ساتھ مناہل کو گھر لانے نکلیں گے۔",
      ),
      mapQuery: "Canal Road Faisalabad",
      schedule: [
        slot(["07:00 PM", "شام ۷:۰۰"], ["Baraat Gathers", "بارات کا اجتماع"], ["Sehra bandi with the family", "اہلِ خانہ کے ساتھ سہرا بندی"]),
        slot(["08:00 PM", "رات ۸:۰۰"], ["Arrival", "آمد"], ["Garlands and rose petals at the gate", "دروازے پر ہار اور گلاب کی پتیاں"], true),
        slot(["08:45 PM", "رات ۸:۴۵"], ["Dinner", "عشائیہ"], ["A Faisalabadi feast", "فیصل آباد کی روایتی دعوت"]),
        slot(["10:00 PM", "رات ۱۰:۰۰"], ["Rukhsati", "رخصتی"], ["Bringing the bride home", "دلہن کو گھر لانا"], true),
      ],
      look: look({
        cream: "#FFF5F5",
        tint: "#FADCDF",
        deep: "#F2B9C0",
        accent: "#A3233A",
        soft: "#FBE4E7",
        flower: { primary: "#C2334D", secondary: "#F6D9DC", dark: "#4A0D19" },
        ink: "#3A1018",
        inkSoft: "#5E2732",
        over: "light",
        stage: "#4A0D19",
        cardAccent: "#F6D9DC",
        backdrop: "radial-gradient(ellipse at 50% 25%, #A3233A 0%, #5A1222 60%, #2A0610 100%)",
        video: m("baraat.mp4"),
        poster: m("baraat-poster.jpg"),
      }),
    },
    {
      id: "waleema",
      kind: "waleema",
      name: t("Walima", "ولیمہ"),
      subtitle: t("The Blossom Evening", "شگوفوں کی شام"),
      date: "2027-03-27",
      day: days.saturday,
      time: "7:30 – 10:30 PM",
      venue: "The Orchard Pavilion",
      address: "Jaranwala Road",
      city: "Faisalabad",
      dressCode: t("Soft pastels & pearls", "ہلکے رنگ اور موتی"),
      message: t(
        "An evening of gratitude among the blossoms, with the people who made us who we are.",
        "شگوفوں کے بیچ شکرانے کی ایک شام، ان سب کے ساتھ جن سے ہماری پہچان ہے۔",
      ),
      mapQuery: "Jaranwala Road Faisalabad",
      schedule: [
        slot(["07:30 PM", "شام ۷:۳۰"], ["Welcome", "استقبال"], ["Pomegranate sherbet in the orchard", "باغ میں انار کا شربت"]),
        slot(["08:15 PM", "رات ۸:۱۵"], ["The Couple's Entrance", "دولہا دلہن کی آمد"], ["Through an arch of blossoms", "پھولوں کی محراب سے"], true),
        slot(["09:00 PM", "رات ۹:۰۰"], ["Walima Dinner", "دعوتِ ولیمہ"], ["A table set among the trees", "درختوں کے بیچ سجا دسترخوان"]),
      ],
      look: look({
        cream: "#F7FAF5",
        tint: "#E6EFE2",
        deep: "#CBDDC4",
        accent: "#3F5A39",
        soft: "#EAF0E6",
        flower: { primary: "#E79AAA", secondary: "#FFFFFF", dark: "#3F5A39" },
        ink: "#22301F",
        inkSoft: "#3E4E3A",
        over: "dark",
        stage: "#F6E6E8",
        cardAccent: "#7A1528",
        backdrop: "linear-gradient(180deg, #FFF1F3 0%, #F6D9DC 100%)",
        video: m("waleema.mp4"),
        poster: m("waleema-poster.jpg"),
        zoom: [1, 1.05],
      }),
    },
  ],
  look: palette({
    page: "#FFF7F6",
    pageDeep: "#F6DFE1",
    ink: "#3A1018",
    inkSoft: "#5E2732",
    muted: "#6A4450",
    gold: "#3F5A39",
    metal: "#D69A88",
    blush: "#A3233A",
    blushSoft: "#F6D9DC",
    blushDeep: "#7A1528",
    farewellAccent: "#A3233A",
    farewellDeep: "#7A1528",
    countdownBg: "radial-gradient(circle at 80% 10%, #F6D9DC 0%, #FFF7F6 50%)",
    scratchBg: "linear-gradient(180deg, #FFF7F6 0%, #F6D9DC 100%)",
    fonts: { display: "DM Serif Display", body: "Lora" },
    motif: "petals",
    blessingFlower: { primary: "#A3233A", secondary: "#F6D9DC", dark: "#4E6B47" },
    scrim: 0.6,
  }),
  entrance: { kind: "ribbon", tapLabel: t("Pull the ribbon", "ربن کھینچیں") },
  media: {
    opening: { video: m("opening.mp4"), poster: m("opening-poster.jpg") },
    closing: { video: m("closing.mp4"), poster: m("closing-poster.jpg") },
    music: music("gulnar", "Original score · plucked strings in a light evening raga"),
    version: "2",
  },
  sections: allSections,
  rsvp: { deadline: "2027-03-12", maxGuests: 10 },
  share: {
    message: t(
      "Hamza & Minahil · Baraat and Walima · Faisalabad, 25 and 27 March 2027.",
      "حمزہ اور مناہل · بارات اور ولیمہ · فیصل آباد، ۲۵ اور ۲۷ مارچ ۲۰۲۷۔",
    ),
  },
  farewell: {
    title: t("With every blossom, thank you", "ہر شگوفے کے ساتھ، شکریہ"),
    body: t(
      "Your presence is the loveliest flower in our garden. We can't wait to celebrate with you.",
      "آپ کی آمد ہمارے باغ کا سب سے خوبصورت پھول ہے۔ آپ کے ساتھ خوشیاں منانے کے منتظر ہیں۔",
    ),
  },
});

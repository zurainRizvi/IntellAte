import type { EventKind, ScheduleItem, Text } from "@/engine/schema";
import type { Occasion } from "./catalog";

/**
 * Wording templates in English and Urdu. `{a}` is the first name shown, `{b}`
 * the second, `{ab}` both joined ("Amal & Hadi"). The editor fills them; the
 * visitor can rewrite any line afterwards.
 */

export type Tone = "warm" | "formal" | "playful";
export const tones: { id: Tone; label: string }[] = [
  { id: "warm", label: "Warm" },
  { id: "formal", label: "Formal" },
  { id: "playful", label: "Playful" },
];

type Pair = [string, string];
const t = ([en, ur]: Pair): Text => ({ en, ur });

type OccasionWords = {
  host: { line: Pair; subline: Pair };
  headline: Record<Tone, Pair>;
  greeting: Record<Tone, Pair>;
  body: Record<Tone, Pair>;
  farewellTitle: Record<Tone, Pair>;
  farewellBody: Record<Tone, Pair>;
  blessing: "nikah" | "child" | null;
};

const salaam: Pair = ["Assalam-o-Alaikum", "السلام علیکم"];

export const occasionWords: Record<Occasion, OccasionWords> = {
  wedding: {
    host: { line: ["Together with their families", "اپنے اہلِ خانہ کے ہمراہ"], subline: ["request the pleasure of your company at the wedding of {ab}", "{ab} کی شادی کی تقریبات میں آپ کی شرکت کے متمنی ہیں"] },
    headline: {
      warm: ["are getting married", "رشتۂ ازدواج میں بندھ رہے ہیں"],
      formal: ["joyfully announce their wedding", "اپنی شادی کا مسرت سے اعلان کرتے ہیں"],
      playful: ["finally said yes!", "آخرکار ہاں ہو گئی!"],
    },
    greeting: { warm: salaam, formal: salaam, playful: ["Hello, family!", "سنیے، سب گھر والو!"] },
    body: {
      warm: ["Three days of music, colour and prayers. Your presence will make our celebrations complete.", "موسیقی، رنگوں اور دعاؤں کے تین دن۔ آپ کی موجودگی سے ہماری خوشیاں مکمل ہوں گی۔"],
      formal: ["We humbly request the honour of your presence as we begin this new chapter, with the blessings of our elders.", "بزرگوں کی دعاؤں کے سائے میں اس نئے سفر کے آغاز پر آپ کی تشریف آوری ہمارے لیے باعثِ عزت ہوگی۔"],
      playful: ["Mehndi dances, baraat drums and far too much biryani. Clear your calendar, you're family now.", "مہندی کا رقص، بارات کے ڈھول اور ڈھیر ساری بریانی۔ اپنا وقت نکال لیجیے، آپ ہمارے اپنے ہیں۔"],
    },
    farewellTitle: { warm: ["With love and gratitude", "محبت اور شکریے کے ساتھ"], formal: ["With our sincere thanks", "تہہِ دل سے شکریہ"], playful: ["See you on the dance floor", "رقص کے میدان میں ملتے ہیں"] },
    farewellBody: {
      warm: ["Thank you for being part of our story. Please keep us in your prayers.", "ہماری کہانی کا حصہ بننے کا شکریہ۔ ہمیں اپنی دعاؤں میں یاد رکھیے۔"],
      formal: ["Your blessings mean the world to us and our families.", "آپ کی دعائیں ہمارے اور ہمارے خاندانوں کے لیے بہت قیمتی ہیں۔"],
      playful: ["Bring your best moves and your appetite.", "اپنا بہترین رقص اور بھرپور بھوک ساتھ لائیے۔"],
    },
    blessing: "nikah",
  },
  nikah: {
    host: { line: ["Together with their families", "اپنے اہلِ خانہ کے ہمراہ"], subline: ["invite you to witness the nikah of {ab}", "{ab} کے نکاح میں شرکت کی دعوت دیتے ہیں"] },
    headline: {
      warm: ["Bound by love, blessed by du'a", "محبت سے بندھے، دعا سے سجے"],
      formal: ["request your presence at their nikah", "اپنے نکاح میں آپ کی شرکت کے خواہاں ہیں"],
      playful: ["are making it official", "اب رشتہ پکا ہو رہا ہے"],
    },
    greeting: { warm: salaam, formal: salaam, playful: salaam },
    body: {
      warm: ["A simple and sacred gathering. Your presence and your prayers are the only gifts we ask for.", "ایک سادہ اور بابرکت محفل۔ آپ کی موجودگی اور دعائیں ہی ہمارے لیے سب سے قیمتی تحفہ ہیں۔"],
      formal: ["With gratitude to Allah, we request the honour of your presence at the nikah ceremony.", "اللہ کے شکر کے ساتھ، نکاح کی تقریب میں آپ کی تشریف آوری ہمارے لیے باعثِ عزت ہوگی۔"],
      playful: ["Ijab, qubool, chhuaray and chai. Come for the du'a, stay for the mithai.", "ایجاب، قبول، چھوارے اور چائے۔ دعا کے لیے آئیے، مٹھائی کے لیے رکیے۔"],
    },
    farewellTitle: { warm: ["Jazak Allah khair", "جزاک اللہ خیر"], formal: ["Jazak Allah khair", "جزاک اللہ خیر"], playful: ["Jazak Allah khair", "جزاک اللہ خیر"] },
    farewellBody: {
      warm: ["Thank you for witnessing the most important promise of our lives.", "ہماری زندگی کے سب سے اہم عہد کا گواہ بننے کا شکریہ۔"],
      formal: ["Please remember us in your prayers.", "براہِ کرم ہمیں اپنی دعاؤں میں یاد رکھیں۔"],
      playful: ["Your du'as are the best gift. The mithai is a close second.", "آپ کی دعائیں بہترین تحفہ ہیں، مٹھائی اس کے بعد۔"],
    },
    blessing: "nikah",
  },
  mehndi: {
    host: { line: ["The families of {ab}", "{ab} کے اہلِ خانہ"], subline: ["invite you to a night of henna, music and colour", "مہندی، موسیقی اور رنگوں کی رات میں آپ کو مدعو کرتے ہیں"] },
    headline: {
      warm: ["A night of henna and song", "مہندی اور گیتوں کی رات"],
      formal: ["request your presence at the mehndi", "مہندی کی تقریب میں آپ کی شرکت کے خواہاں ہیں"],
      playful: ["Bring your best dance moves", "اپنا بہترین رقص ساتھ لائیے"],
    },
    greeting: { warm: salaam, formal: salaam, playful: ["Hello, hello!", "سنیے، سنیے!"] },
    body: {
      warm: ["Marigolds, dholak and the whole family in yellow. Come and fill the night with song.", "گیندے کے پھول، ڈھولک اور پیلے جوڑوں میں سارا خاندان۔ آئیے اور رات کو گیتوں سے بھر دیجیے۔"],
      formal: ["We would be honoured by your presence at the mehndi celebration.", "مہندی کی تقریب میں آپ کی تشریف آوری ہمارے لیے باعثِ عزت ہوگی۔"],
      playful: ["Tappay, boliyan and a dance-off nobody will win gracefully. Wear something that twirls.", "ٹپے، بولیاں اور رقص کا مقابلہ۔ گھیر دار جوڑا پہن کر آئیے۔"],
    },
    farewellTitle: { warm: ["See you in yellow", "پیلے رنگ میں ملتے ہیں"], formal: ["With our thanks", "شکریے کے ساتھ"], playful: ["Warm up those voices", "گلا تیار رکھیں"] },
    farewellBody: {
      warm: ["The henna is ready. All we need is you.", "مہندی تیار ہے، بس آپ کا انتظار ہے۔"],
      formal: ["Your presence will make the evening complete.", "آپ کی موجودگی سے شام مکمل ہوگی۔"],
      playful: ["The dholak won't play itself!", "ڈھولک خود نہیں بجے گی!"],
    },
    blessing: null,
  },
  dholki: {
    host: { line: ["The cousins", "کزنز"], subline: ["are throwing a dholki for {ab}", "{ab} کے لیے ڈھولکی سجا رہے ہیں"] },
    headline: {
      warm: ["Bring your voice, we'll bring the dholak", "آواز آپ لائیں، ڈھولک ہم لائیں گے"],
      formal: ["invite you to a dholki evening", "ڈھولکی کی شام میں آپ کو مدعو کرتے ہیں"],
      playful: ["Loudest night of the season", "سیزن کی سب سے رونق بھری رات"],
    },
    greeting: { warm: ["Hello, hello!", "سنیے، سنیے!"], formal: salaam, playful: ["Oye, listen up!", "اوئے، سنو!"] },
    body: {
      warm: ["Tappay, boliyan, chaat and chai. Come ready to sing.", "ٹپے، بولیاں، چاٹ اور چائے۔ گانے کے لیے تیار ہو کر آئیں۔"],
      formal: ["Please join us for an evening of traditional songs with family and friends.", "اہلِ خانہ اور دوستوں کے ساتھ روایتی گیتوں کی شام میں تشریف لائیے۔"],
      playful: ["Every khala on the dance floor, midnight biryani, and no one leaves early.", "ہر خالہ رقص میں، آدھی رات کی بریانی، اور کوئی جلدی نہیں جائے گا۔"],
    },
    farewellTitle: { warm: ["See you there!", "وہیں ملتے ہیں!"], formal: ["With our thanks", "شکریے کے ساتھ"], playful: ["Warm up those voices", "گلا تیار رکھیں"] },
    farewellBody: {
      warm: ["It isn't a dholki without you.", "آپ کے بغیر ڈھولکی ادھوری ہے۔"],
      formal: ["We look forward to welcoming you.", "ہمیں آپ کے استقبال کا انتظار رہے گا۔"],
      playful: ["The dholak won't play itself!", "ڈھولک خود نہیں بجے گی!"],
    },
    blessing: null,
  },
  engagement: {
    host: { line: ["Together with their families", "اپنے اہلِ خانہ کے ہمراہ"], subline: ["joyfully announce the engagement of {ab}", "{ab} کی منگنی کا مسرت سے اعلان کرتے ہیں"] },
    headline: {
      warm: ["Two rings, one promise", "دو انگوٹھیاں، ایک وعدہ"],
      formal: ["are pleased to announce their engagement", "اپنی منگنی کا اعلان کرتے ہوئے خوشی محسوس کرتے ہیں"],
      playful: ["Put a ring on it!", "انگوٹھی پہنا دی!"],
    },
    greeting: { warm: salaam, formal: salaam, playful: ["Guess what?", "پتا ہے کیا؟"] },
    body: {
      warm: ["Rings, roses and a room full of the people we love. Please join us for the ring ceremony.", "انگوٹھیاں، گلاب اور پیاروں سے بھری محفل۔ رسمِ انگوٹھی میں ہمارے ساتھ شامل ہوں۔"],
      formal: ["We request the pleasure of your company at the engagement ceremony.", "منگنی کی تقریب میں آپ کی شرکت ہمارے لیے باعثِ مسرت ہوگی۔"],
      playful: ["It's official-ish. Come for the rings, stay for the cake.", "بات پکی ہو گئی۔ انگوٹھیوں کے لیے آئیے، کیک کے لیے رکیے۔"],
    },
    farewellTitle: { warm: ["Thank you for loving us", "ہم سے محبت کا شکریہ"], formal: ["With our thanks", "شکریے کے ساتھ"], playful: ["Chapter one, done", "پہلا باب مکمل"] },
    farewellBody: {
      warm: ["This is only the first chapter, and we're so glad you're in it.", "یہ تو بس پہلا باب ہے، اور ہمیں خوشی ہے کہ آپ اس کا حصہ ہیں۔"],
      formal: ["Your blessings mean a great deal to us.", "آپ کی دعائیں ہمارے لیے بہت معنی رکھتی ہیں۔"],
      playful: ["Next stop: the wedding. Start practising your dance.", "اگلا پڑاؤ: شادی۔ رقص کی مشق شروع کر دیجیے۔"],
    },
    blessing: null,
  },
  aqiqah: {
    host: { line: ["With grateful hearts", "شکرگزار دلوں کے ساتھ"], subline: ["we welcome our little {a}", "ہم اپنے ننھے {a} کو خوش آمدید کہتے ہیں"] },
    headline: {
      warm: ["Our first ray of light has arrived", "ہماری پہلی کرن آ گئی ہے"],
      formal: ["invite you to the aqiqah of {a}", "{a} کے عقیقے میں آپ کو مدعو کرتے ہیں"],
      playful: ["Tiny human, big celebration", "ننھی جان، بڑی خوشی"],
    },
    greeting: { warm: salaam, formal: salaam, playful: salaam },
    body: {
      warm: ["Please join us for {a}'s aqiqah: a lunch of thanks, and many, many du'as.", "{a} کے عقیقے میں تشریف لائیے: شکرانے کا ظہرانہ اور ڈھیروں دعائیں۔"],
      formal: ["With gratitude to Allah, we request your presence at the aqiqah of our child.", "اللہ کے شکر کے ساتھ، اپنے بچے کے عقیقے میں آپ کی شرکت کے خواہاں ہیں۔"],
      playful: ["Tiny socks, big du'as and a generous pot of biryani.", "ننھے موزے، بڑی دعائیں اور بریانی کی بھری دیگ۔"],
    },
    farewellTitle: { warm: ["From our little one, thank you", "ہمارے ننھے کی طرف سے شکریہ"], formal: ["Jazak Allah khair", "جزاک اللہ خیر"], playful: ["Thank you from the tiniest guest", "ننھے مہمان کی طرف سے شکریہ"] },
    farewellBody: {
      warm: ["Please keep our little one in your du'as.", "ہمارے ننھے کو اپنی دعاؤں میں یاد رکھیے۔"],
      formal: ["May Allah accept your prayers for our child.", "اللہ ہمارے بچے کے لیے آپ کی دعائیں قبول فرمائے۔"],
      playful: ["Naps permitting, see you there.", "اگر نیند اجازت دے، تو وہیں ملتے ہیں۔"],
    },
    blessing: "child",
  },
  birthday: {
    host: { line: ["You're invited", "آپ مدعو ہیں"], subline: ["to celebrate {a}'s birthday", "{a} کی سالگرہ منانے کے لیے"] },
    headline: {
      warm: ["Let's celebrate together", "آئیے مل کر جشن منائیں"],
      formal: ["request your company at a birthday dinner", "سالگرہ کے عشائیے میں آپ کی شرکت کے خواہاں ہیں"],
      playful: ["Another trip around the sun", "سورج کا ایک اور چکر"],
    },
    greeting: { warm: ["Hey you", "سنیے"], formal: salaam, playful: ["Hey you!", "ارے آپ!"] },
    body: {
      warm: ["Good food, good music and the people we love most. It wouldn't be the same without you.", "اچھا کھانا، اچھی موسیقی اور ہمارے سب سے پیارے لوگ۔ آپ کے بغیر بات نہیں بنے گی۔"],
      formal: ["We would be delighted if you could join us for an evening of celebration.", "جشن کی اس شام میں آپ کی شرکت ہمارے لیے خوشی کا باعث ہوگی۔"],
      playful: ["Cake, loud music and absolutely no speeches. Dress to impress.", "کیک، اونچی موسیقی اور کوئی تقریر نہیں۔ سج دھج کر آئیے۔"],
    },
    farewellTitle: { warm: ["Can't wait to see you", "آپ کا انتظار رہے گا"], formal: ["With our thanks", "شکریے کے ساتھ"], playful: ["Party on", "جشن جاری رہے"] },
    farewellBody: {
      warm: ["Thank you for being part of another year.", "ایک اور سال کا حصہ بننے کا شکریہ۔"],
      formal: ["We look forward to celebrating with you.", "آپ کے ساتھ جشن منانے کا انتظار رہے گا۔"],
      playful: ["Bring your appetite and your best dance moves.", "بھوک اور بہترین رقص ساتھ لائیے۔"],
    },
    blessing: null,
  },
  anniversary: {
    host: { line: ["With love from the family", "خاندان کی طرف سے محبت کے ساتھ"], subline: ["celebrating the anniversary of {ab}", "{ab} کی شادی کی سالگرہ کا جشن"] },
    headline: {
      warm: ["Still choosing each other", "آج بھی ایک دوسرے کا انتخاب"],
      formal: ["invite you to an anniversary celebration", "شادی کی سالگرہ کی تقریب میں آپ کو مدعو کرتے ہیں"],
      playful: ["Years later, still laughing", "برسوں بعد بھی ہنسی جاری"],
    },
    greeting: { warm: salaam, formal: salaam, playful: ["Hello, dear ones", "پیارے دوستو"] },
    body: {
      warm: ["A lifetime of small moments, and every one of them with you. Join us for an evening of thanks.", "چھوٹے چھوٹے لمحوں کی ایک عمر، اور ہر لمحہ آپ کے ساتھ۔ شکرانے کی شام میں تشریف لائیے۔"],
      formal: ["We request the pleasure of your company as we give thanks for the years behind us.", "گزرے برسوں کے شکرانے کی اس محفل میں آپ کی شرکت ہمارے لیے باعثِ مسرت ہوگی۔"],
      playful: ["Same couple, more grey hair, better stories. Come and hear them.", "وہی جوڑی، کچھ سفید بال، اور زیادہ مزے دار قصے۔ آ کر سنیے۔"],
    },
    farewellTitle: { warm: ["Thank you for walking with us", "ہمارے ساتھ چلنے کا شکریہ"], formal: ["With our thanks", "شکریے کے ساتھ"], playful: ["Here's to the next ones", "اگلے برسوں کے نام"] },
    farewellBody: {
      warm: ["You have been part of every chapter.", "آپ ہر باب کا حصہ رہے ہیں۔"],
      formal: ["Your presence honours our family.", "آپ کی موجودگی ہمارے خاندان کے لیے باعثِ عزت ہے۔"],
      playful: ["Bring a story about us. The funnier the better.", "ہمارے بارے میں کوئی قصہ لائیے، جتنا مزے دار اتنا اچھا۔"],
    },
    blessing: null,
  },
  corporate: {
    host: { line: ["The {a} team", "{a} کی ٹیم"], subline: ["invites you to a special evening", "ایک خاص شام میں آپ کو مدعو کرتی ہے"] },
    headline: {
      warm: ["Celebrate the next chapter with us", "اگلے باب کا جشن ہمارے ساتھ منائیے"],
      formal: ["requests the pleasure of your company", "آپ کی شرکت کی خواہاں ہے"],
      playful: ["Big news, bigger party", "بڑی خبر، بڑا جشن"],
    },
    greeting: { warm: ["Dear partner", "محترم شراکت دار"], formal: ["Dear guest", "محترم مہمان"], playful: ["Hello there", "خوش آمدید"] },
    body: {
      warm: ["Meet the team, see what we've been building and celebrate with the people who made it possible.", "ٹیم سے ملیے، ہمارا کام دیکھیے اور ان لوگوں کے ساتھ جشن منائیے جنہوں نے یہ ممکن بنایا۔"],
      formal: ["We would be honoured by your presence at this occasion.", "اس موقع پر آپ کی تشریف آوری ہمارے لیے باعثِ عزت ہوگی۔"],
      playful: ["Ribbon, music, dinner and a few surprises. You won't want to miss it.", "فیتہ، موسیقی، عشائیہ اور کچھ سرپرائز۔ آپ اسے یاد نہیں کرنا چاہیں گے۔"],
    },
    farewellTitle: { warm: ["Thank you for building with us", "ہمارے ساتھ تعمیر کا شکریہ"], formal: ["With our sincere thanks", "تہہِ دل سے شکریہ"], playful: ["See you there", "وہیں ملتے ہیں"] },
    farewellBody: {
      warm: ["Every milestone is shared with partners like you.", "ہر سنگِ میل آپ جیسے شراکت داروں کے ساتھ ہی ممکن ہے۔"],
      formal: ["We look forward to welcoming you.", "ہمیں آپ کے استقبال کا انتظار رہے گا۔"],
      playful: ["Bring a friend and a good appetite.", "کسی دوست اور اچھی بھوک کے ساتھ آئیے۔"],
    },
    blessing: null,
  },
};

const slot = (time: Pair, title: Pair, desc: Pair, filled = false): ScheduleItem => ({ time: t(time), title: t(title), desc: t(desc), filled });

/** Default content for each kind of event. */
export const eventPresets: Record<EventKind, { name: Pair; subtitle: Pair; time: string; dress: Pair; message: Pair; schedule: ScheduleItem[] }> = {
  mehndi: {
    name: ["Mehndi", "مہندی"], subtitle: ["A Night of Colour", "رنگوں کی رات"], time: "7:00 PM onwards",
    dress: ["Yellows, greens & mirror-work", "پیلا، سبز اور شیشے کا کام"], message: ["Henna, dholak and songs until late.", "مہندی، ڈھولک اور رات گئے تک گیت۔"],
    schedule: [slot(["07:00 PM", "شام ۷:۰۰"], ["Arrival", "آمد"], ["Marigold welcome", "گیندے کے پھولوں سے استقبال"]), slot(["08:00 PM", "رات ۸:۰۰"], ["Mehndi Rasm", "رسمِ مہندی"], ["Henna and songs", "مہندی اور گیت"], true), slot(["09:30 PM", "رات ۹:۳۰"], ["Dinner & Dances", "عشائیہ اور رقص"], ["The cousins take the floor", "کزنز کی باری"])],
  },
  baraat: {
    name: ["Baraat", "بارات"], subtitle: ["The Grand Arrival", "شاندار آمد"], time: "8:00 PM",
    dress: ["Formal · jewel tones", "رسمی · گہرے رنگ"], message: ["The groom's procession arrives with dhol and flowers.", "ڈھول اور پھولوں کے ساتھ دولہا کی بارات کی آمد۔"],
    schedule: [slot(["08:00 PM", "رات ۸:۰۰"], ["Baraat Arrives", "بارات کی آمد"], ["Dhol and rose petals", "ڈھول اور گلاب کی پتیاں"], true), slot(["09:00 PM", "رات ۹:۰۰"], ["Dinner", "عشائیہ"], ["Served in the main hall", "مرکزی ہال میں"]), slot(["10:30 PM", "رات ۱۰:۳۰"], ["Rukhsati", "رخصتی"], ["With prayers and tears", "دعاؤں اور آنسوؤں کے ساتھ"], true)],
  },
  waleema: {
    name: ["Walima", "ولیمہ"], subtitle: ["A Celebration of Thanks", "شکرانے کی دعوت"], time: "8:00 PM",
    dress: ["Formal · soft pastels", "رسمی · ہلکے رنگ"], message: ["Dinner in honour of the newly married couple.", "نئے جوڑے کے اعزاز میں عشائیہ۔"],
    schedule: [slot(["08:00 PM", "رات ۸:۰۰"], ["Reception", "استقبالیہ"], ["Meet the couple", "دلہا دلہن سے ملاقات"], true), slot(["09:00 PM", "رات ۹:۰۰"], ["Dinner", "عشائیہ"], ["Served at the tables", "میزوں پر"])],
  },
  nikah: {
    name: ["Nikah", "نکاح"], subtitle: ["A Sacred Afternoon", "ایک بابرکت دوپہر"], time: "3:00 PM",
    dress: ["Modest whites & soft pastels", "سادہ سفید اور ہلکے رنگ"], message: ["Ijab-o-qubool before family and witnesses.", "اہلِ خانہ اور گواہوں کے سامنے ایجاب و قبول۔"],
    schedule: [slot(["03:00 PM", "سہ پہر ۳:۰۰"], ["Arrival", "آمد"], ["Guests gather", "مہمانوں کی آمد"]), slot(["03:30 PM", "سہ پہر ۳:۳۰"], ["Khutbah & Nikah", "خطبہ اور نکاح"], ["Ijab-o-qubool", "ایجاب و قبول"], true), slot(["04:15 PM", "شام ۴:۱۵"], ["Du'a & Chhuaray", "دعا اور چھوارے"], ["Dates shared for barakah", "برکت کے لیے چھوارے"])],
  },
  dholki: {
    name: ["Dholki", "ڈھولکی"], subtitle: ["Songs on the Rooftop", "چھت پر گیت"], time: "8:00 PM till late",
    dress: ["Bright colours & mirror-work", "شوخ رنگ اور شیشے کا کام"], message: ["A night of dholak, tappay and dancing.", "ڈھولک، ٹپوں اور رقص کی رات۔"],
    schedule: [slot(["08:00 PM", "رات ۸:۰۰"], ["Chai & Chaat", "چائے اور چاٹ"], ["Fuel up", "تیاری"]), slot(["08:45 PM", "رات ۸:۴۵"], ["Dholak Circle", "ڈھولک کی محفل"], ["Tappay and boliyan", "ٹپے اور بولیاں"], true), slot(["11:00 PM", "رات ۱۱:۰۰"], ["Midnight Biryani", "آدھی رات کی بریانی"], ["Tradition", "روایت"])],
  },
  engagement: {
    name: ["Engagement", "منگنی"], subtitle: ["An Evening of Rings", "انگوٹھیوں کی شام"], time: "7:00 PM",
    dress: ["Semi-formal", "نیم رسمی"], message: ["Two families, two rings and one happy evening.", "دو خاندان، دو انگوٹھیاں اور ایک خوشیوں بھری شام۔"],
    schedule: [slot(["07:00 PM", "شام ۷:۰۰"], ["Welcome", "استقبال"], ["Drinks at the door", "دروازے پر مشروبات"]), slot(["07:45 PM", "شام ۷:۴۵"], ["Ring Ceremony", "رسمِ انگوٹھی"], ["The big moment", "خاص لمحہ"], true), slot(["08:30 PM", "رات ۸:۳۰"], ["Dinner", "عشائیہ"], ["And cake", "اور کیک"])],
  },
  aqiqah: {
    name: ["Aqiqah", "عقیقہ"], subtitle: ["A Lunch of Thanks", "شکرانے کا ظہرانہ"], time: "1:00 PM",
    dress: ["Comfortable · soft colours", "آرام دہ · ہلکے رنگ"], message: ["Du'as for the little one, and lunch for everyone.", "ننھے مہمان کے لیے دعائیں اور سب کے لیے ظہرانہ۔"],
    schedule: [slot(["01:00 PM", "دوپہر ۱:۰۰"], ["Welcome", "استقبال"], ["Meet the baby (gently)", "بچے سے ملیے (آہستہ سے)"]), slot(["01:30 PM", "دوپہر ۱:۳۰"], ["Quran Khwani & Du'a", "قرآن خوانی اور دعا"], ["Blessings for the little one", "ننھے مہمان کے لیے دعائیں"], true), slot(["02:15 PM", "دوپہر ۲:۱۵"], ["Lunch", "ظہرانہ"], ["Shared with family", "اہلِ خانہ کے ساتھ"])],
  },
  birthday: {
    name: ["Birthday", "سالگرہ"], subtitle: ["Let's Celebrate", "آئیے جشن منائیں"], time: "8:00 PM",
    dress: ["Dress to impress", "سج دھج کر"], message: ["Music, dinner and cake at midnight.", "موسیقی، عشائیہ اور آدھی رات کو کیک۔"],
    schedule: [slot(["08:00 PM", "رات ۸:۰۰"], ["Arrivals", "آمد"], ["Welcome drinks", "استقبالیہ مشروبات"]), slot(["09:00 PM", "رات ۹:۰۰"], ["Dinner", "عشائیہ"], ["Good food, good company", "اچھا کھانا، اچھی صحبت"]), slot(["11:30 PM", "رات ۱۱:۳۰"], ["Cake", "کیک"], ["Make a wish", "دعا مانگیے"], true)],
  },
  anniversary: {
    name: ["Anniversary", "شادی کی سالگرہ"], subtitle: ["An Evening of Thanks", "شکرانے کی شام"], time: "7:30 PM",
    dress: ["Smart · a touch of silver", "شائستہ · چاندی کی جھلک"], message: ["Dinner, old photographs and new memories.", "عشائیہ، پرانی تصاویر اور نئی یادیں۔"],
    schedule: [slot(["07:30 PM", "شام ۷:۳۰"], ["Welcome", "استقبال"], ["Photo wall of the years", "برسوں کی تصاویر"]), slot(["08:30 PM", "رات ۸:۳۰"], ["Toasts & Du'a", "کلمات اور دعا"], ["From the children", "بچوں کی طرف سے"], true), slot(["09:00 PM", "رات ۹:۰۰"], ["Dinner", "عشائیہ"], ["And dessert", "اور میٹھا"])],
  },
  opening: {
    name: ["Grand Opening", "افتتاحی تقریب"], subtitle: ["Ribbon Cutting & Dinner", "فیتہ کاٹنے کی رسم اور عشائیہ"], time: "5:00 – 8:00 PM",
    dress: ["Business formal", "کاروباری رسمی لباس"], message: ["Ribbon cutting at sunset, then tours and dinner.", "غروب کے وقت فیتہ کاٹنے کی رسم، پھر دورہ اور عشائیہ۔"],
    schedule: [slot(["05:00 PM", "شام ۵:۰۰"], ["Arrivals", "آمد"], ["Registration at the door", "دروازے پر رجسٹریشن"]), slot(["05:45 PM", "شام ۵:۴۵"], ["Ribbon Cutting", "فیتہ کاٹنے کی رسم"], ["With our partners", "شراکت داروں کے ہمراہ"], true), slot(["07:00 PM", "شام ۷:۰۰"], ["Dinner", "عشائیہ"], ["Networking", "ملاقاتیں"])],
  },
  handover: {
    name: ["Handover", "حوالگی کی تقریب"], subtitle: ["Keys to New Homes", "نئے گھروں کی چابیاں"], time: "11:00 AM",
    dress: ["Smart casual", "شائستہ عام لباس"], message: ["Keys, a walkthrough and lunch with the team.", "چابیاں، دورہ اور ٹیم کے ساتھ ظہرانہ۔"],
    schedule: [slot(["11:00 AM", "صبح ۱۱:۰۰"], ["Welcome", "استقبال"], ["Coffee on site", "موقع پر کافی"]), slot(["11:30 AM", "صبح ۱۱:۳۰"], ["Key Handover", "چابیوں کی حوالگی"], ["The moment", "خاص لمحہ"], true), slot(["12:30 PM", "دوپہر ۱۲:۳۰"], ["Lunch", "ظہرانہ"], ["With the team", "ٹیم کے ساتھ"])],
  },
  gala: {
    name: ["Gala Dinner", "گالا ڈنر"], subtitle: ["A Black-Tie Evening", "ایک رسمی شام"], time: "8:00 PM",
    dress: ["Black tie", "بلیک ٹائی"], message: ["Awards, dinner and live music.", "اعزازات، عشائیہ اور لائیو موسیقی۔"],
    schedule: [slot(["08:00 PM", "رات ۸:۰۰"], ["Reception", "استقبالیہ"], ["Welcome drinks", "استقبالیہ مشروبات"]), slot(["09:00 PM", "رات ۹:۰۰"], ["Awards", "اعزازات"], ["Honouring our partners", "شراکت داروں کی پذیرائی"], true), slot(["10:00 PM", "رات ۱۰:۰۰"], ["Dinner & Music", "عشائیہ اور موسیقی"], ["Live band", "لائیو بینڈ"])],
  },
};

/** Fill `{a}`, `{b}`, `{ab}` placeholders in a bilingual pair. */
export function fill(pair: Pair, names: { a: Text; b?: Text }): Text {
  const join = (lang: "en" | "ur") => {
    const a = lang === "ur" ? names.a.ur || names.a.en : names.a.en;
    const b = names.b ? (lang === "ur" ? names.b.ur || names.b.en : names.b.en) : "";
    return { a, b, ab: b ? (lang === "ur" ? `${a} اور ${b}` : `${a} & ${b}`) : a };
  };
  const sub = (s: string, lang: "en" | "ur") => {
    const n = join(lang);
    return s.replaceAll("{ab}", n.ab).replaceAll("{a}", n.a).replaceAll("{b}", n.b);
  };
  return { en: sub(pair[0], "en"), ur: sub(pair[1], "ur") };
}

export const asText = t;

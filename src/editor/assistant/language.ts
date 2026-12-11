import { knownNames } from "../names";

/**
 * Visitors write in English, Roman Urdu, Urdu script, or all three at once,
 * with typos. `normalize` rewrites what they typed into plain English keywords
 * the rule tables understand, without touching names (their case is kept).
 */

const URDU_DIGITS = /[۰-۹٠-٩]/g;
const digit = (c: string) => String((c.charCodeAt(0) - (c >= "۰" ? 0x6f0 : 0x660)) % 10);

/** Urdu-script words → English keywords. Longest first. */
const URDU_WORDS: [string, string][] = [
  ["آخر میں", " at the end "], ["تیسری", " third "], ["تیسرا", " third "], ["چوتھی", " fourth "], ["ہمارے", " our "], ["ہماری", " our "], ["باقی", " baaki "],
  ["کا میوزک", " music "], ["میوزک", " music "], ["بہت اچھا لگا", " liked "], ["اچھا لگا", " liked "], ["ترتیب", " layout "], ["رنگ نہیں", " not colours "], ["ڈیلیٹ", " delete "], ["چلائیں", " play "], ["حوالے کے لیے", " for reference "], ["والے صفحے", " page "],
  // Files and references (longest first).
  ["بالکل ایسا ہی", " exactly like this "], ["ہوبہو", " exactly like this "], ["ایسا ہی", " like this "], ["ایسی ہی", " like this "], ["اسی طرح", " like this "], ["اس طرح", " like this "],
  [" کے رنگ", " ke colour "], [" کی رنگت", " ke colour "], ["ریفرنس", " reference "], ["حوالے", " reference "], ["آئیڈیا", " idea "], ["آئیڈیے", " ideas "], ["دیکھنے کے لیے", " just to show "],
  ["یہ والی", " this one "], ["وہ والی", " that one "], ["یہ والا", " this one "], ["وہ والا", " that one "],
  ["یہ تصویریں", " these photos "], ["یہ تصویر", " this photo "], ["وہ تصویر", " that photo "], ["اس تصویر", " this photo "], ["یہ ویڈیو", " this video "], ["وہ ویڈیو", " that video "], ["اس ویڈیو", " this video "], ["اس کارڈ", " this card "], ["یہ کارڈ", " this card "],
  ["تصویریں", " photos "], ["تصاویر", " photos "], ["تصویر", " photo "], ["فوٹو", " photo "], ["ویڈیوز", " videos "], ["ویڈیو", " video "],
  ["آخری صفحے", " last page "], ["آخری صفحہ", " last page "], ["آخری پیج", " last page "], ["شروع میں", " at the opening "], ["آغاز میں", " at the opening "],
  ["لگا دیں", " put "], ["لگائیں", " put "], ["لگا دو", " put "], ["دونوں", " both "], ["پہلی", " first "], ["پہلا", " first "], ["دوسری", " second "], ["دوسرا", " second "], ["آخری", " last "],
  ["صرف", " just "], ["تحریر", " wording "], ["الفاظ", " wording "], ["فونٹ", " font "], ["ڈیزائن", " design "], ["پسند آیا", " liked "], ["پسند ہے", " liked "], ["کے لیے", " for "], ["کیلئے", " for "],
  ["سے ہٹا دیں", " remove from "],
  ["ہلکے رنگ", " lighter colours "], ["ہلکا رنگ", " lighter colours "], ["ہلکا", " lighter "], ["ہلکے", " lighter "], ["گہرا", " darker "], ["گہرے", " darker "],
  ["رنگ", " colour "], ["کر دیں", " make "], ["کردیں", " make "], ["کارڈ", " card "],
  ["کی جگہ", " -> "], ["کے بجائے", " -> "], ["لکھیں", " "], ["لکھ دیں", " "], ["دلہن", " bride "], ["دولہا", " groom "], ["دلہا", " groom "],
  ["موسیقی بند", " no music "], ["گانا بند", " no music "], ["میوزک بند", " no music "],
  ["اسلام آباد", " Islamabad "], ["فیصل آباد", " Faisalabad "], ["حیدرآباد", " Hyderabad "],
  ["نکاح", " nikah "], ["مہندی", " mehndi "], ["مایوں", " mehndi "], ["بارات", " baraat "], ["رخصتی", " baraat "], ["ولیمہ", " walima "],
  ["شادی", " shaadi "], ["منگنی", " engagement "], ["سالگرہ", " birthday "], ["عقیقہ", " aqiqah "], ["ڈھولکی", " dholki "],
  ["لاہور", " Lahore "], ["کراچی", " Karachi "], ["ملتان", " Multan "], ["پشاور", " Peshawar "], ["راولپنڈی", " Rawalpindi "], ["کوئٹہ", " Quetta "], ["سیالکوٹ", " Sialkot "],
  ["جنوری", " january "], ["فروری", " february "], ["مارچ", " march "], ["اپریل", " april "], ["مئی", " may "], ["جون", " june "],
  ["جولائی", " july "], ["اگست", " august "], ["ستمبر", " september "], ["اکتوبر", " october "], ["نومبر", " november "], ["دسمبر", " december "],
  ["سرخ", " red "], ["لال", " red "], ["سبز", " green "], ["ہرا", " green "], ["نیلا", " blue "], ["پیلا", " yellow "], ["گلابی", " pink "],
  ["سنہرا", " gold "], ["سنہری", " gold "], ["کالا", " black "], ["سیاہ", " black "], ["سفید", " white "], ["جامنی", " purple "],
  ["اردو", " urdu "], ["انگریزی", " english "], ["تاریخ", " date "], ["وقت", " time "], ["جگہ", " venue "], ["نام", " names "], ["رنگ", " colour "],
  ["شکریہ", " thanks "], ["سلام", " hello "], ["قیمت", " price "], ["کتنے", " how much "], ["کر دیں", " make "], ["کریں", " make "], ["ہٹا دیں", " remove "],
  ["ساڑھے", " saadhe "], ["پونے", " paune "], ["ڈھائی", " dhai "], ["ڈیڑھ", " dedh "], ["پانچ", " paanch "], ["چھ", " chay "], ["سات", " saat "], ["آٹھ", " aath "], ["نو بجے", " nau baje "],
  ["شام", " pm "], ["رات", " pm "], ["صبح", " am "], ["بجے", " baje "], ["اور", " and "],
];
/** Urdu-script words that are instructions, never names. */
const URDU_MONTHS = new Set(["جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"]);
export const URDU_KEYWORDS = new Set(URDU_WORDS.map(([u]) => u).concat(["کارڈ", "میں", "کو", "کا", "کی", "کے", "ہے", "ہیں", "دیں", "کر", "یہ", "بھی", "پر", "سے", "لیے", "کیلئے", "پلیز"]));

/** Roman Urdu and common typos → English. Applied as whole-word, case-insensitive rewrites. */
const ROMAN: [RegExp, string][] = [
  // Places on the page ("sab se upar le aao"), before "sab" becomes "all".
  [/\b(sab ?se|sabse|bilkul) (upar|oopar|uper|pehle)\b(?:\s+(?:le aao|le ao|lao|kar do|kardo|kr do|rakho|karo))?/gi, " move to the top "],
  [/\b(sab ?se|sabse|bilkul) (neeche|niche|akhir|aakhir)( mein| pe)?\b(?:\s+(?:le jao|kar do|kardo|kr do|rakho|karo))?/gi, " move to the end "],
  [/\b(dua|duaa|du'a) (wala|wali|ka|ki|walay)? ?(section|page|hissa)\b/gi, "blessing section"],
  [/\b(saath saath|sath sath|ek hi jagah|ek jagah|ek hi page|ek page)\b/gi, "together"], [/\balag alag\b/gi, "separately"],
  [/\b(teeno|teenon|teenoun)\b/gi, "all three"], [/\b(dono|donon|dono hi)\b/gi, "both"],
  [/\b(card |jab )?(khulte|khulne|khulta|khule|khole|kholne)( waqt| pe| par)?\b/gi, " opening "], [/\b(parda|parde|pardah|purda)\b/gi, "curtain"],
  [/\b(ho jaayein|ho jayein|ho jaye|ho jaaye|hon|hone chahiye)\b/gi, "want"], [/\b(dikhao|dikha do|dikhaein|dikhayein|dikhaiye)\b/gi, "show"],
  [/\b(?:the )?boy'?s name\b/gi, "groom name"], [/\b(?:the )?girl'?s name\b/gi, "bride name"],
  [/\b(\w+) (wale|wala|wali|ke|ki) din\b/gi, "on the $1 day"],
  [/\b(dopahar|dopehar|shaam|sham|raat)\s+(\d{1,2}(?:[:.]\d{2})?)\b(?![:.]?\d|\s*(?:baje|bajay|am|pm))/gi, "$2 pm"], [/\b(subah|subha)\s+(\d{1,2}(?:[:.]\d{2})?)\b(?![:.]?\d|\s*(?:baje|bajay|am|pm))/gi, "$2 am"],
  // Moods in Urdu: shahi (royal), sada (simple), rangeela (colourful), purana (traditional).
  [/\b(shahi|shaahi|nawabi|mughlai)\b/gi, "royal"], [/\b(sada|saada|simple sa)\b/gi, "minimal"], [/\b(rangeela|rangila|rang birangi|rangbirangi)\b/gi, "festive"],
  [/\b(purana|puraana|desi|riwayati)\b/gi, "traditional"], [/\b(khoobsurat|khubsurat|pyara|pyaara)\b/gi, "beautiful"],
  [/\b(wapas|wapis|waapas) (pehle|pehlay) (jaisa|jesa|jaise|wala)( hi)?( kar do| kardo| kr do| karo| kar dein)?\b|\bpehle (jaisa|jesa) (kar do|kardo|kr do|karo)\b/gi, "undo"],
  [/\b(bjy|bjay|bje|bajey|bajy)\b/gi, "baje"], [/\b(\d{1,2})\s*baje\s+din\b/gi, "$1 pm"],
  [/\b(uda|ooda|oda|jamni|baingani)\b/gi, "purple"], [/\b(taaron|taron|sitaron|sitaaron|taare|taray)\b/gi, "stars"], [/\b(darwaza|darwaaza|darwaze|phatak)\b/gi, "gate"],
  // Typos people make in a hurry.
  [/\b(grrom|grom|groon|grooom)\b/gi, "groom"], [/\b(weding|wedig|weddng)\b/gi, "wedding"], [/\b(chnge|chnage|chng|chage)\b/gi, "change"],
  [/\b(names?) 2 (?=[a-z])/gi, "$1 to "],
  // "bohat dark hai": a complaint, so the opposite is wanted.
  [/\b(?:too|bohat|bahut|bohot|boht|zyada|ziada|itna|kafi|very) (dark|light|bright)\b(?:\s+(?:hai|h|he|hy|lagta hai|lag raha hai))?(?=\s*(?:[.,!?]|$))/gi, "too $1"],
  [/\b(page|section) (pehle|pehlay)\b/gi, "$1 first"], [/\b(phir|phr)\b/gi, "then"],
  [/\b(udte|udti|urte|urti|udta|urta) (hue|huay|hui|hoay)\b/gi, "flying"],
  [/\b(asr|maghrib|isha|zuhr)\s+(?:ke|kay|k)\s+(?:baad|bad|time|waqt)\b/gi, "after $1"],
  [/\b(phoolon|phoolo|phulon)\b/gi, "petals"], [/\b(girti|girte|girta) (hui|huay|hue)\b/gi, "falling"],
  [/\b(masti|mazedar|mazay|mazaydar|mazedaar)\b/gi, "fun"], [/\b(bana|banao|bana do|bana dein|banaa do)\b/gi, "make"],
  [/\b(aapas|apas) (mein|me|main) (badal|badlo|change|exchange|swap)\b/gi, "swap"], [/\bek hi din\b|\bsame din\b/gi, "same day"],
  [/\b4 (?=(my|our|the|u|you)\b)/gi, "for "], [/\bsis\b/gi, "sister"], [/\bbro\b/gi, "brother"],
  [/\b(aaj|aj)\b/gi, "today"], [/\b(parson|parso|parsoon)\b/gi, "day after tomorrow"],
  [/\b(plz|pls|plzz|plox)\b/gi, "please"], [/\b(thx|thnx|thanx|thnks)\b/gi, "thanks"],
  // "Hadi ki jagah Haadi" (Haadi instead of Hadi) reads like an arrow.
  [/\b(?:ki|ke|kay) (?:jagah|jaga|bajaye|bajae)\b/gi, " -> "],
  [/\b(ladke|larke|ladka|larka|munday|munde) (ka|ki|ke) (naam|name)\b/gi, "groom name"],
  [/\b(ladki|larki|kuri) (ka|ki|ke) (naam|name)\b/gi, "bride name"],
  [/\b(add|ad) (karo|kardo|kar do|kar dein|kijiye)\b/gi, "add"],
  [/\b(ek|aik)\s+(hafte|hafta|haftay|week)\b/gi, "one week"], [/\b(do)\s+(hafte|haftay|weeks?)\b/gi, "two weeks"],
  [/\b(\w+)\s+(din|dinon)\b/gi, "$1 days"], [/\b(hafte|hafta|haftay)\b/gi, "week"],
  [/\b(aage|agay|aagay)\s+(kar|kr|karo|kardo|kar do)\b/gi, "postpone"], [/\b(peeche|pichay|pehle)\s+(kar|kr|karo|kardo|kar do)\b/gi, "bring forward"],
  [/\b(sab|saare|sare|tamam)\b/gi, "all"],
  [/\b(gaana|gana|gaane|music|mausiqi|song)\s+(band|bund|off)\b/gi, "no music"],
  [/\b(band|bund)\s+(kar\s*(do|dein|den|dain|dijiye)|karo)\b/gi, "off"],
  [/\b(hata|hatta|nikal|nikaal|hatao|nikalo)\s*(do|dein|den|dain|dijiye|dena)?\b/gi, "remove"],
  [/\b(laga|lagao|daal|dal|shamil)\s*(do|dein|den|dain|dijiye|karein|kar do)\b/gi, "add"],
  [/\b(badal|badlo|tabdeel)\s*(do|dein|den|dain|dijiye|karein|kar do)?\b/gi, "change"],
  [/\bkar\s*(do|dein|den|dain|dijiye|dena)\b|\bkardo\b|\bkardein\b|\bkarein\b|\bkaren\b|\bkijiye\b/gi, "make"],
  [/\b(shukriya|shukria|jazakallah|jazak allah|thanku|thnx|thx|ty)\b/gi, "thanks"],
  [/\b(a?s+ala+m+\s*[uo]?\s*-?\s*alai?kum|assalamualaikum|salam|salaam|aoa)\b/gi, "salaam"],
  [/\b(kitna|kitne|kitni|qeemat|keemat)\b/gi, "how much"],
  [/\b(laal|lal|surkh)\b/gi, "red"], [/\b(peela|peeli|pila|pili)\b/gi, "yellow"], [/\b(hara|hari|sabz)\b/gi, "green"],
  [/\b(neela|neeli|nila|nili)\b/gi, "blue"], [/\bgulabi\b/gi, "pink"], [/\b(kala|kaala|kali|kaali|siyah)\b/gi, "black"],
  [/\b(safed|sufaid|safaid)\b/gi, "white"], [/\b(sunehra|sunehri|sunehray)\b/gi, "gold"], [/\b(jamni|baingani)\b/gi, "purple"],
  [/\bnarangi\b/gi, "orange"], [/\bfirozi\b/gi, "turquoise"], [/\baasmani\b/gi, "sky"],
  [/\b(gehra|gehri|gehre)\b/gi, "darker"], [/\b(halka|halki|halke)\b/gi, "lighter"],
  [/\b(tareekh|tarikh|tareek)\b/gi, "date"], [/\bwaqt\b/gi, "time"], [/\b(jagah|maqam)\b/gi, "venue"],
  [/\b(naam|nam)\b/gi, "names"], [/\brang\b(?!\s*mahal)/gi, "colour"], [/\bzyada\b/gi, "more"], [/\brasmi\b/gi, "formal"], [/\b(mazedar|mazay\s*ka)\b/gi, "fun"],
  [/\b(khoobsurat|khubsurat|pyara|pyari)\b/gi, "prettier"], [/\bmein\b/gi, "in"], [/\baur\b/gi, "and"],
  [/\b(walimah|waleemah|valima|valeema|walema)\b/gi, "walima"], [/\b(nikkah|nikha|nikaah)\b/gi, "nikah"], [/\b(mehendi|mehandi|mehndhi|mendhi)\b/gi, "mehndi"],
  [/\b(barat|baraat|baaraat)\b/gi, "baraat"], [/\b(dholak night|dholki night)\b/gi, "dholki"], [/\b(colors|colours)\b/gi, "colours"],
  [/\b(jummah|jumma|jumah|juma)\b/gi, "jumuah"],
  [/\b(dulhan|dulhann|dulhun)\b/gi, "bride"], [/\b(dulha|dulhe|dulhay|doolha)\b/gi, "groom"],
  [/\b(hamari|hamara|hamare|hamaray)\b/gi, "our"], [/\b(meri|mera|mere|meray)\b/gi, "my"], [/\b(chahiye|chahiyay|chahye|chaiye)\b/gi, "want"],
  [/\b(sakte|sakti|sakta)\s+(hain|hai|hy|hen)\b/gi, "can"], [/\b(jugnu|jugnoo)\b/gi, "fireflies"], [/\b(phool|pattiyan|pankhuriyan)\b/gi, "petals"],
  [/\b(sitare|sitaray|taare|taray)\b/gi, "stars"], [/\b(chiragh|chiraagh|diye|diya)\b/gi, "lanterns"], [/\b(parinday|parinde|chiriyan)\b/gi, "birds"],
  [/\s*(?:->|→|=>|➡️?)\s*/g, " -> "], [/\bplz|pls\b/gi, "please"],
];

/** "7 baje shaam" → "7 pm"; "11 baje subah" → "11 am". */
const HOURS: Record<string, number> = { ek: 1, aik: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chay: 6, chhe: 6, che: 6, saat: 7, aath: 8, ath: 8, nau: 9, das: 10, gyarah: 11, gyara: 11, barah: 12, bara: 12 };

function clockWords(s0: string): string {
  // "saadhe 7" 7:30, "sawa 9" 9:15, "paune 8" 7:45, "dhai" 2:30, "dedh" 1:30.
  const hour = (w: string) => (/^\d{1,2}$/.test(w) ? Number(w) : HOURS[w.toLowerCase()]);
  const H = `(\\d{1,2}|${Object.keys(HOURS).join("|")})`;
  const s = s0
    .replace(new RegExp(`\\b(?:saadhe|saade|saadhay|sarhe|saarhe|sadhe|saray|sarhay)\\s+${H}\\b(?!:)`, "gi"), (m, w) => (hour(w) ? `${hour(w)}:30` : m))
    .replace(new RegExp(`\\b(?:sawa|sava|sowa)\\s+${H}\\b(?!:)`, "gi"), (m, w) => (hour(w) ? `${hour(w)}:15` : m))
    .replace(new RegExp(`\\b(?:paune|pone|paunay|pauney|ponay)\\s+${H}\\b(?!:)`, "gi"), (m, w) => (hour(w) ? `${hour(w) === 1 ? 12 : hour(w) - 1}:45` : m))
    .replace(/\b(?:dhai|dhaai|dhaayi|dhayi)\b(?=\s*(?:baje|bajay|pm|am|$|,))/gi, "2:30")
    .replace(/\b(?:dedh|derh|daidh|deydh)\b(?=\s*(?:baje|bajay|pm|am|$|,))/gi, "1:30");
  return s
    // "saat baje" → "7 baje"; "subah 11 baje" → "11 baje subah".
    .replace(new RegExp(`\\b(${Object.keys(HOURS).join("|")})\\s+(baje|bajay)\\b`, "gi"), (_, w, b) => `${HOURS[w.toLowerCase()]} ${b}`)
    .replace(/\b(subah|subha|dopahar|dopehar|shaam|sham|raat)\s+(\d{1,2}(?:[:.]\d{2})?)\s*(baje|bajay)\b/gi, "$2 baje $1")
    .replace(/\b(10|11)(?:[:.](\d{2}))?\s*(?:baje|bajay)(?!\s*(?:shaam|sham|raat|dopahar|dopehar|pm|subah|subha|am))\b/gi, (_, h, m) => `${h}${m ? `:${m}` : ""} am`)
    .replace(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:baje|bajay)\s*(subah|subha|am)\b/gi, (_, h, m) => `${h}${m ? `:${m}` : ""} am`)
    .replace(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:baje|bajay)(?:\s*(shaam|sham|raat|dopahar|dopehar|pm))?\b/gi, (_, h, m) => `${h}${m ? `:${m}` : ""} pm`);
}

/** "Hira ki mehndi" → "Hira's mehndi" so names are found. */
const POSSESSIVE = /\b(\p{L}[\p{L}'-]+)\s+(?:ki|ka|ke)\s+(?=(?:mehndi|shaadi|shadi|walima|nikah|baraat|dholki|engagement|mangni|birthday|salgirah|aqiqah|anniversary)\b)/giu;

export function normalize(input: string): string {
  let s = ` ${input.replace(URDU_DIGITS, digit)} `;
  for (const [u, en] of URDU_WORDS) s = s.split(u).join(en);
  // Apostrophes inside a name ("Sa'diya") are not word breaks; "Hira's" keeps its 's.
  s = s.replace(/(\p{L})['’](?!s\b)(\p{L})/gu, "$1qzapq$2");
  for (const [re, en] of ROMAN) s = s.replace(re, en);
  s = s.replace(/qzapq/g, "'");
  s = clockWords(s).replace(POSSESSIVE, "$1's ");
  return s.replace(/\s+/g, " ").trim();
}

/** Urdu-script words that look like names (not instructions). Known names come first, in order. */
export function urduNames(input: string): string[] {
  const known = knownNames(input).filter((n) => /[؀-ۿ]/.test(input[n.at]));
  if (known.length) return known.map((n) => input.slice(n.at, n.at + n.len));
  const pair = /([؀-ۿ]{2,}(?:\s[؀-ۿ]{2,})?)\s+(?:اور|و|&|and)\s+([؀-ۿ]{2,})/.exec(input);
  const candidates = pair ? [pair[1], pair[2]] : input.split(/[\s,،]+/).filter((w) => /^[؀-ۿ]{2,}$/.test(w));
  // Not digits or months ("۱۵ نومبر").
  return candidates.map((w) => w.trim()).filter((w) => w && !/[۰-۹٠-٩0-9]/.test(w) && !w.split(/\s/).some((x) => URDU_KEYWORDS.has(x) || URDU_MONTHS.has(x)));
}

/** Title-case a name typed in lower case ("hiba" → "Hiba"). */
export const titleCase = (s: string) => s.replace(/(^|[\s-])(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());

/** Remove phone numbers and emails: never echoed, never learned, never stored. */
// A phone number, but not a date written 2027-02-21.
const PHONE = /(?<![\d-])(?!\d{4}-\d{2}-\d{2}\b)\+?\d[\d\s-]{8,}\d/g;
export const stripContact = (s: string) => s.replace(/\S+@\S+\.\w+/g, " ").replace(PHONE, " ");
export const hasContact = (s: string) => /\S+@\S+\.\w+/.test(s) || new RegExp(PHONE.source).test(s);

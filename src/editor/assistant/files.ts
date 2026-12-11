/**
 * The visitor's own photos and videos in the chat: which go ON the card (and
 * where), and which are only a reference for the studio ("this is the vibe we
 * like"). Pure logic, so the rules can be tested without a browser.
 */
import { applyAll, type EditorAction } from "../actions";
import { hexToOklch } from "../color";
import { parseKind } from "../intent";
import type { Recipe } from "../recipe";
import { normalize } from "./language";
import type { AssistantReply } from "./types";

export const ASPECTS = ["colours", "style", "layout", "font", "opening", "wording", "music", "venue", "outfit", "overall"] as const;
export type Aspect = (typeof ASPECTS)[number];
export type FileKind = "image" | "video" | "doc";
export type Slot = "opening" | "closing" | number;

/** A file the visitor added (kept on their device). */
export type FileInfo = { id: string; name: string; kind: FileKind; role?: "reference" | "use"; aspects?: Aspect[]; note?: string; colors?: string[] };
/** What happened to one file this turn. */
export type FileUpdate = { id: string; role: "reference" | "use" | "unused"; aspects?: Aspect[]; note?: string; slot?: Slot };

/* ------------------------------------------------------------------ words */

const REF =
  /\b(reference|refrence|refernce|referance|refrnce|ref|references|inspiration|inspirations|inspo|inspired|moodboard|mood board|for the vibe|vibe|vibes|like this|like these|like that|something like|similar|same (?:style|vibe|feel|look|theme|design|type|kind)|isi (?:tarah|tarha|jaisa|jaisi|jaise|style|type)|is (?:tarah|tarha) (?:ka|ki|ke)|aisa hi|aisi hi|aise hi|aisa|aisi|jaisa|jaisi|jaise|idea(?:s)?(?: ke liye| kay liye| k liye| ke lye)?|dekhne (?:ke|k) liye|sirf dekh|just to show|to show you|for you to see|just so you (?:know|see)|not (?:for|on|in) the card|don'?t (?:put|use|add|show)|na lagana|na lagaen|na lagayen|mat lagana|mat lagao|mat lagaen|nahi lagana|nahi lagani|card (?:pe|par|mein) nahi|copy (?:this|it|that|exactly)|exactly like|pinterest|friend'?s card|cousin'?s card|someone else'?s|someone'?s card|screenshot|insp\w*ation|inspir\w*|insper\w*|insipration|lyk (?:dis|this|that)|like dis|sumthing lyk|smthng|example|examples|in (?:this|that|the same) spirit|what we(?:'re| are)? (?:like|want|going for|love)|going for|how (?:i|we) want it to look|(?:just|only)(?: to)? show(?:ing)?|to show (?:you|the studio|what|how)|for the studio|to the studio|ideas?|finds?|hubahu|yehi card|bilkul (?:aisa|aisi|yehi|same)|koi farq na|acha laga|achha laga|pasand (?:aaya|aya|hai|hain)|liked|loved|love (?:the|how|this)|i like (?:the|how|this)|feel ke liye|mood|(?:sister|brother|cousin|friend|bhabhi|bhai|behen|baji|aunty|khala|phuppo|someone|somebody|their|her|his)'?s?\s+(?:wedding\s+|nikah\s+|shaadi\s+)?(?:invite|invitation|card|e-?card|video|cards)|walkthrough|3d|replicate|recreate|copy|exact|exactly|just so you know|so you know|how it looks|for the (?:\w+ )?(?:style|idea|vibe|feel|look)|samples?|(?:dost|friend|cousin|behen|bhai)\s+(?:ka|ki|ke)|(?:font|fonts|colou?rs?|wording|layout|music|style|opening)\s+(?:like|jaisa|jaisi|jaise)\s+(?:the|this|that|ye|is)?\s*(?:first|second|third|last|other|1st|2nd|3rd|one|pic|photo|video)|feel the same|same (?:feel|look|vibe|style)|the same)\b/i;
const FILE_NOUN = /\b(photos?|pics?|pictures?|images?|videos?|vids?|clips?|reels?|screenshots?|files?|docs?|pdfs?|attachments?|attached|reference|references|inspo|selfies?)\b/i;
const AS_REF = /\bas (?:a |an |the |my |our )?(?:reference|references|ref|inspiration|inspo|example|moodboard)\b|\bfor (?:the )?(?:reference|inspiration|inspo)\b/i;
const NEG_USE = /\b(?:don'?t|dont|do not|never|shouldn'?t|should not|no need to|not to)\s+(?:be\s+)?(?:put|use|add|show|place|include|be on|go on|appear)\b|\b(?:not|nothing|none of (?:it|them|these))\s+(?:goes?\s+|go\s+)?(?:on|in|for)\s+the card\b|\bshouldn'?t be (?:on|in)\b|\b(?:mat|na|nahi|nahin|nai)\s+(?:lagana|lagao|lagaen|lagayen|lagani|lagain|daalna|dalna|add|put)\b|\b(?:lagana|lagani|lagane|dalna|daalna|add|put)\s+(?:nahi|nahin|mat|nai)\b|\bany of (?:it|them)\b|\bnothing goes\b|\b(?:card|card pe|card par|card in)\s+(?:pe\s+|par\s+)?(?:nahi|nahin|mat)\b/i;
const DROP = /\b(delete|remove|discard|hata do|hatao|hata dein|nikal do|get rid of|throw away|don'?t need (?:it|them|this|that)|no longer need|forget (?:it|that|the))\b/i;
const FROM_CARD = /\b(?:from|off|se)\s+(?:the\s+)?card\b|\boff the (?:page|card)\b/i;
const ALSO = /\b(too|also|as well|bhi|same for|the same)\b/i;
const OUR = /\b(our|my|apni|apna|hamari|hamara|meri|mera|own)\s+(?:own\s+)?(?:photo|pic|picture|image|video|clip|selfie|couple|tasveer)/i;
const NOT_REF = /\b(?:not|no|nahi|nahin)\s+(?:just\s+|only\s+|sirf\s+)?(?:as\s+|for\s+|a\s+|an\s+)?(?:reference|inspiration|inspo)\b|\b(?:reference|inspiration) nahi\b|\b(?:it'?s|this is|ye|yeh) (?:not|nahi) (?:a |just a )?(?:reference|inspiration)\b/i;
const USE =
  /\b(use|using|put|add|place|set|show|play|plays|playing|make (?:it|this|that) (?:the|our|my)|as (?:the|our|my) (?:opening|intro|closing|ending|first|last)|laga\w*|lagao|lagaen|lagayen|daal\w*|dal do|dalo|rakh do|rakho|rakhein|chala do|chalao|chalana|on the card|card (?:pe|par|mein) (?:laga|daal|dal|rakh|lagao|chala))\b/i;
const OPENING = /\b(opening|open|intro|introduction|start|starting|beginning|shuru|shuruat|entrance|first page|pehla page|front)\b/i;
const CLOSING = /\b(closing|close|ending|end pe|end par|end mein|end me|very end|the end|akhri page|aakhri|akhri|at the end|in the end|end page|last page|farewell|aakhir|akhir|aakhri page|outro|goodbye page)\b/i;
const IMAGE_WORDS = /\b(photos?|pics?|pictures?|images?|tasveer\w*|tasweer\w*|fotos?|selfies?|screenshots?|ss|jpe?g|png)\b/i;
const VIDEO_WORDS = /\b(videos?|vids?|clips?|reels?|films?|footage|movie)\b/i;
const DOC_WORDS = /\b(docs?|documents?|pdfs?|files? with the details|word file)\b/i;
const FILE_WORDS = new RegExp(`${IMAGE_WORDS.source}|${VIDEO_WORDS.source}|${DOC_WORDS.source}|\\b(file|files|attachment|attachments|the one|ones|this one|that one|first one|second one|last one|both|dono|teeno|all of them|the rest|baaki|reference|references|inspo|inspiration)\\b`, "i");
const ASPECT_WORDS: [Aspect, RegExp][] = [
  ["colours", /\b(colou?rs?|colrs|clrs|palette|rang|rangon|shades?|tones?|hues?)\b/i],
  ["style", /\b(style|vibe|vibes|feel|theme|look|mood|aesthetic|design|andaaz|andaz)\b/i],
  ["layout", /\b(layout|arrangement|order|sequence|structure|placement|composition|setup of the page)\b/i],
  ["font", /\b(fonts?|typography|lettering|calligraphy|writing style|handwriting|typeface|khat)\b/i],
  ["opening", /\b(opening|intro|entrance|animation|animated|opens|how it starts|transitions?|motion|movement)\b/i],
  ["wording", /\b(wording|words|text|lines|poetry|shayari|message|alfaaz|alfaz)\b/i],
  ["music", /\b(music|songs?|soundtrack|audio|nasheed|tune|gaana|gana)\b/i],
  ["venue", /\b(venue|hall|marquee|stage|decor|decoration|setup|lighting|lights|flowers arrangement)\b/i],
  ["outfit", /\b(outfits?|dress|dresses|lehenga|lehnga|sherwani|clothes|jora|joda|kapde|kapray|gharara|sharara|attire)\b/i],
  ["overall", /\b(exactly|same as|copy|similar|like this|like these|aisa hi|aisi hi|isi tarah|is tarah|overall|whole thing|everything|poora|pura|sab kuch|jaisa|jaisi|hubahu|yehi card|koi farq na|in this spirit|lyk dis)\b/i],
];
const COLOUR_FROM = /\bcolou?rs?\s+(?:b|bhi|also)\s+(?:same|aise|aisa)\b|\bfrom (?:that|this|the|my) (?:reference|ref|photo|pic|one)\b.{0,40}\bcolou?rs?\b|\bcolou?rs?\b.{0,30}\b(?:se|say)\s+(?:lo|le lo|lein|lena|kar do|recolou?r)\b|\brecolou?r\b|\b(?:ke|ki|k|isi|is)\s+(?:photo\s+|pic\s+|tasveer\s+)?(?:ke\s+|ki\s+)?colou?rs?\b|\bcolou?rs?\s+(?:bhi\s+)?(?:aise|aisa|aisi|waise|jaise)\b|\b(colou?rs?|colrs|clrs|palette|rang)\b.{0,40}\b(from|like|lyk|of|as in|match|matching|same as|in (?:this|that|the)|ke|ki|jaise|jaisa)\b|\b(match|use|take|pick|copy|lo|le lo)\b.{0,25}\bcolou?rs?\b|\b(ke|ki|k)\s+rang\b|\bcolou?rs? (?:from|of) (?:this|that|the|it|my)\b/i;
const DOWNLOAD = /ڈاؤن ?لوڈ|\b(?:download\w*|downlod)\b|\b(?:original|hd|raw|source|full)\s+(?:hd\s+)?(?:file|video|film|mp4|music|audio|photos?)\b|\bfilm\b.{0,25}\b(?:mp4|de do|dedo|bhej|send me)\b|\b(?:get|send|give|bhej|de do)\b.{0,25}\b(?:her|his|their|someone'?s|other|another|dusre|doosre)\b.{0,25}\b(?:photos?|videos?|films?|files?|pics?)\b|\b(download|downlod|save|export|get the (?:file|mp4|video)|send me the (?:video|film|file|mp4)|dl)\b.{0,40}\b(videos?|films?|clips?|mp4|cards?|designs?|files?|photos?|pictures?)\b|\b(videos?|films?|mp4|cards?)\b.{0,30}\b(download|downloadable)\b/i;
const NAME_LOOKS_REF = /screen ?shot|screenshot|invite|invitation|card|design|inspo|inspiration|reference|\bref\b|ref[-_ ]|pinterest|\bpin[-_]|sample|example|template|moodboard/i;

const ORD: [RegExp, number | "last"][] = [
  [/\b(first|frst|fist|1st|pehli|pehla|pehle|pehlay|pehlii|1st one|number one|no\.? ?1)\b/i, 0],
  [/\b(second|secnd|2nd|dusri|doosri|dusra|doosra|dosri|number two|no\.? ?2)\b/i, 1],
  [/\b(third|3rd|teesri|tisri|teesra|number three|no\.? ?3)\b/i, 2],
  [/\b(fourth|4th|chothi|chauthi)\b/i, 3],
  [/\b(last|final|aakhri|akhri|aakhir wali|latest)\b/i, "last"],
];

const SKIP_NAME_TOKENS = /^(img|image|images|whatsapp|screenshot|screen|shot|video|vid|jpeg|jpg|png|webp|mp4|mov|webm|pdf|docx|copy|final|new|edit|edited|file|photo|pic|at|pm|am|wa\d*|the|and|our|my)$/i;
const nameTokens = (name: string) =>
  name
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .split(/[^A-Za-z]+/)
    .filter((t) => t.length >= 4 && !SKIP_NAME_TOKENS.test(t))
    .map((t) => t.toLowerCase());

/* ----------------------------------------------------------------- helpers */

const label = (f: FileInfo) => `“${f.name}”`;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Where each upload sits on the card now. */
export function slotsOf(r: Recipe): Map<string, Slot> {
  const out = new Map<string, Slot>();
  if (r.media.opening?.kind === "upload") out.set(r.media.opening.id, "opening");
  if (r.media.closing?.kind === "upload") out.set(r.media.closing.id, "closing");
  for (const [k, m] of Object.entries(r.media.events)) if (m.kind === "upload") out.set(m.id, Number(k));
  return out;
}

function aspectsIn(raw: string): Aspect[] {
  // "not the colours", "rang nahi", "keep my colours": not what they like about it.
  const text = raw.replace(/\b(?:not|no|nahi|na|without)\s+(?:the\s+)?(\w+)|\b(\w+)\s+(?:nahi|not)\b|\bkeep (?:my|our) \w+/gi, " ");
  const found = ASPECT_WORDS.filter(([, re]) => re.test(text)).map(([a]) => a);
  // "like this" with nothing more specific: the whole thing.
  const specific = found.filter((a) => a !== "overall");
  if (found.includes("overall") && specific.length && !/\b(exactly|copy|same as|everything|sab kuch|all kuch|bilkul|whole|hubahu)\b/i.test(text)) return specific;
  return found;
}

/** Split into the separate things said, keeping "the first one … the second one …" apart. */
export function clausesOf(text: string): string[] {
  const lead =
    "(?:the\\s+|this\\s+|that\\s+|these\\s+|ye\\s+|yeh\\s+|wo\\s+|woh\\s+|its?\\s+|it'?s\\s+|they'?re\\s+|my\\s+|our\\s+|also\\s+)?(?:woh|wo|ye|yeh|isay|ise|usay|jo|bride|groom|dulha|dulhan|font|colou?rs?|wording|layout|chothi|chauthi|fourth|4th|frst|secnd|\\d\\b|our|my|hamari|hamara|meri|mera|apni|apna|baqi|baki|bakki|opening|intro|entrance|names?|date|venue|mehndi|baraat|barat|walima|waleema|nikah|dholki|starry|lanterns?|confetti|fireflies|birds|leaves|first|second|third|last|other|middle|pehli|dusri|doosri|teesri|aakhri|video|videos|photo|photos|pic|pics|picture|pictures|image|images|screenshot|one|ones|two|rest|baaki|reference|references|inspo|both|dono|use|put|keep|make|play|move|place|set|add|change|remove|delete|take|show|send|\\d(?:st|nd|rd|th)\\b)";
  return text
    .split(new RegExp(`\\n+|(?<=[.!?۔])\\s+|[;،؛]\\s*|,\\s*(?=(?:and\\s+|but\\s+|aur\\s+|or\\s+|then\\s+|phir\\s+)?${lead})|\\s+(?:and|but|while|whereas|aur|or|lekin|magar|jabke|then|phir)\\s+(?=${lead})`, "i"))
    .map((c) => c.trim())
    .filter(Boolean)
    .flatMap(splitCardFromFiles)
    .reduce<string[]>((out, c) => {
      // "1st | 2nd are references": a bare ordinal joins the next part.
      const prev = out[out.length - 1];
      if (prev && /^(?:the\s+)?(?:first|second|third|1st|2nd|3rd|pehli|dusri|doosri|teesri)(?:\s+one)?$/i.test(prev)) out[out.length - 1] = `${prev} and ${c}`;
      else out.push(c);
      return out;
    }, []);
}

/** A definite change to the card itself: an opening, floating things, a date, names. */
const CARD_VALUE = /\b(curtains?|gate|jharoka|ribbon|scroll|lanterns?|petals|seal|starfield|starry|stars|birds|confetti|fireflies|leaves|music off|no music|dark|light)\b|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\b(?:bride|groom|dulhan|dulha)(?:'?s)?\s+(?:is|name|ka naam)|\bnames?\s+(?:is|are|to)\b/i;
const pieceKind = (p: string) => {
  const n = normalize(p);
  if (FILE_NOUN.test(n) || REF.test(n) || /\b(this|these|ye|yeh|it|them)\b/i.test(n)) return "file";
  return CARD_VALUE.test(n) ? "card" : "plain";
};
/** "confetti please, and this clip for the ending" → the card part and the file part, apart. */
function splitCardFromFiles(clause: string): string[] {
  const pieces = clause.split(/\s*(?:,|\+)\s*|\s+(?:and|aur|&)\s+(?=\S)/i).filter(Boolean);
  if (pieces.length < 2) return [clause];
  const kinds = pieces.map(pieceKind);
  if (!kinds.includes("card") || !kinds.includes("file")) return [clause];
  const out: { kind: string; text: string }[] = [];
  pieces.forEach((p, i) => {
    const k = kinds[i] === "plain" && out.length ? out[out.length - 1].kind : kinds[i];
    const last = out[out.length - 1];
    if (last && last.kind === k) last.text += `, ${p}`;
    else out.push({ kind: k, text: p });
  });
  return out.map((o) => o.text);
}

export type FileContext = { attached: FileInfo[]; had: FileInfo[] };

/** Slot words ("on the last page") aren't file ordinals. */
const slotFree = (c: string) =>
  c.replace(/\b(?:the\s+)?(?:first|last|final|pehl[ae]|pehli|aakhri|akhri|end|ending|closing|opening)\s+(?:page|screen|slide|safha|safhe|safhay|part)\b|\bat the (?:end|start|beginning)\b/gi, " ");

const WORDNUM: Record<string, number> = { two: 2, "2": 2, do: 2, three: 3, "3": 3, teen: 3, four: 4, "4": 4 };

/** Indexes picked by ordinals ("1st and 2nd", "first two", "the middle one", "last two"). */
function ordinalPicks(c: string, n: number): number[] | null {
  const t = slotFree(c);
  const out = new Set<number>();
  const firstN = t.match(/\b(?:first|pehli|pehle|starting)\s+(two|three|four|2|3|4|do|teen)\b/i);
  if (firstN) for (let i = 0; i < Math.min(n, WORDNUM[firstN[1].toLowerCase()]); i++) out.add(i);
  const lastN = t.match(/\b(?:last|aakhri|akhri|final)\s+(two|three|four|2|3|4|do|teen)\b/i);
  if (lastN) for (let i = Math.max(0, n - WORDNUM[lastN[1].toLowerCase()]); i < n; i++) out.add(i);
  if (/\b(middle|beech|bich|center|centre)\b/i.test(t) && n >= 3) out.add(Math.floor(n / 2));
  const rest = t.replace(/\b(?:first|pehli|pehle|starting|last|aakhri|akhri|final)\s+(?:two|three|four|2|3|4|do|teen)\b/gi, " ");
  // Bare numbers: "1 aur 2 inspo hain, 3 mehndi pe" (not dates or times).
  for (const m of rest.matchAll(/(?<![\d:/.-])\b([1-6])\b(?![\d:/.-]|\s*(?:st|nd|rd|th)?\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|pm|am|baje|bje|o'?clock|mb|minutes?|min|sec|days?|din))/gi)) {
    const i = Number(m[1]) - 1;
    if (i < n) out.add(i);
  }
  for (const [re, k] of ORD) {
    if (!new RegExp(re.source, "gi").test(rest)) continue;
    const i = k === "last" ? n - 1 : k;
    if (i >= 0 && i < n) out.add(i);
  }
  return out.size ? [...out].sort((a, b) => a - b) : null;
}

const DEICTIC = /\b(this|these|that|those|it|its|ye|yeh|is (?=photo|pic|video|card|tasveer|jaise|jaisa|jaisi|ki|ka|ke|wali|wala|ko|tarah)|isay|attached|the attached|other|ise|isko|usko|us|wo|woh|wali|wala|one|ones|them|unko|inko)\b|یہ|وہ|اس/i;

/** Which files a clause is about. `null` when it names none (or can't tell). */
function targetsOf(clause: string, raw: string, ctx: FileContext, carried: FileInfo[] | null, taken: Set<string>, placed: Map<string, Slot>, r?: Recipe, initial?: Map<string, Slot>): { files: FileInfo[] | null; ambiguous: boolean; except?: FileInfo[] } {
  const all = [...ctx.had, ...ctx.attached];
  // "the closing photo" / "opening wali video": the file already there.
  const at = clause.match(/\b(closing|ending|last page|opening|intro)\s+(?:page\s+)?(?:wali|wala|vali|one|photo|pic|picture|video|clip|ki|ka)\b/i);
  if (at) {
    const want: Slot = /closing|ending|last/i.test(at[1]) ? "closing" : "opening";
    const f = all.find((x) => placed.get(x.id) === want);
    if (f) return { files: [f], ambiguous: false };
  }
  const evAt = clause.match(/\b(mehndi|baraat|barat|walima|waleema|nikah|dholki)\s+(?:page\s+)?(?:wali|wala|ki|ka|vali)?\s*(?:photo|pic|picture|image|video|clip|one|wali|wala)\b/i);
  if (evAt && !all.some((f) => nameTokens(f.name).includes(evAt[1].toLowerCase()))) {
    const kind = parseKind(evAt[1]);
    const idx = kind && r ? r.events.findIndex((e) => e.kind === kind) : -1;
    const f = idx >= 0 ? all.find((x) => placed.get(x.id) === idx) : undefined;
    if (f) return { files: [f], ambiguous: false };
  }
  // A name from the file ("the sherwani pic", "the walima one", "the screenshot").
  const byName = all.filter(
    (f) =>
      nameTokens(f.name).some((t) => new RegExp(`\\b${t}s?\\b`, "i").test(clause) || new RegExp(`\\b${t}s?\\b`, "i").test(raw) || new RegExp(`\\b${normalize(t).trim()}s?\\b`, "i").test(clause)) ||
      (/\b(screen ?shots?|ss)\b/i.test(clause) && /screen ?shot/i.test(f.name)),
  );
  const wantsImage = IMAGE_WORDS.test(clause) && !VIDEO_WORDS.test(clause);
  const wantsVideo = VIDEO_WORDS.test(clause) && !IMAGE_WORDS.test(clause);
  const wantsDoc = DOC_WORDS.test(clause);
  const kindOk = (f: FileInfo) => (wantsImage ? f.kind === "image" : wantsVideo ? f.kind === "video" : wantsDoc ? f.kind === "doc" : true);
  const byKind = byName.filter(kindOk);
  if (byKind.length && byKind.length < all.length) return { files: byKind, ambiguous: false };
  const refersBack = /\b(sent|shared|uploaded|attached earlier|bheji|bheja|bhejii|di thi|diya tha|earlier|before|pehle wali|pehle wala|last time|everything|all of it|any of it)\b/i.test(clause);
  const fresh = ctx.attached.filter((f) => f.kind !== "doc" || wantsDoc);
  let pool = ctx.attached.length && !refersBack ? (wantsDoc ? ctx.attached : fresh) : all.filter((f) => f.kind !== "doc" || wantsDoc);
  if (/\b(?:the|my|our|jo|wo|woh) (?:refe?re?nce|references|inspo)\b|\brefe?re?nce (?:photos?|pics?|pictures?|images?|videos?|wali|wala|waali)\b|\b(?:dono|both|saari|sari|all) refe?re?nce\b|\brefe?re?nce hai\b/i.test(clause)) {
    const refs = all.filter((f) => f.role === "reference");
    if (refs.length && !ctx.attached.length) pool = refs;
  }
  // "the one that's on the card", "jo card pe hai", "card wali": what's on the card now.
  const onCard = clause.search(/\b(?:the one|the ones|jo|wo|woh)\s+(?:that'?s\s+|that is\s+|thats\s+|abhi\s+)?(?:on the card|card pe|card par)\b|\bcard (?:wali|wala|waali)\b/i);
  const refAt = clause.search(/\brefe?re?nce\b/i);
  if (onCard >= 0 && !(refAt >= 0 && refAt < onCard)) {
    const on = all.filter((f) => initial?.has(f.id));
    if (on.length) return { files: on, ambiguous: false };
  }
  const jo = clause.match(/\bjo\s+(?:abhi\s+)?(opening|closing|mehndi|baraat|walima|waleema|nikah)\s+(?:mein|me|pe|par|per)\s+(?:hai|tha|thi|lagi)\b/i);
  if (jo && initial) {
    const want = /opening/i.test(jo[1]) ? "opening" : /closing/i.test(jo[1]) ? "closing" : r ? r.events.findIndex((e) => e.kind === parseKind(jo[1])) : -1;
    const f = all.find((x) => initial.get(x.id) === want);
    if (f) return { files: [f], ambiguous: false };
  }
  if (/\b(?:as|for) (?:the )?(?:opening|intro)\b|\bopening (?:mein|me|pe)\b/i.test(clause) && !wantsImage && pool.some((f) => f.kind === "video")) pool = pool.filter((f) => f.kind === "video");
  if (wantsImage) pool = pool.filter((f) => f.kind === "image");
  else if (wantsVideo) pool = pool.filter((f) => f.kind === "video");
  else if (wantsDoc) pool = pool.filter((f) => f.kind === "doc");
  if (!pool.length) return { files: null, ambiguous: false };

  // "all except the last one"
  const exc = clause.match(/\b(?:siwaye|siwa|except|besides|other than|apart from|but not|chhor ke|chor ke|chhor kar|chor kar)\b(.*)$/i);
  if (exc) {
    const picks = ordinalPicks(exc[1], pool.length);
    const out = picks ? picks.map((i) => pool[i]) : [];
    if (out.length) return { files: pool.filter((f) => !out.includes(f)), ambiguous: false, except: out };
  }
  if (/\b(the rest|rest of them|rest|others|the other ones|other two|other three|baaki|baqi|baki|remaining|everything else|all else|else)\b/i.test(clause)) {
    const rest = pool.filter((f) => !taken.has(f.id));
    return { files: rest.length ? rest : null, ambiguous: false };
  }
  const picks = ordinalPicks(clause, pool.length);
  if (picks) {
    // "doosri" also means "the other": the one not yet talked about.
    if (picks.length === 1 && /\b(dusri|doosri|dusra|doosra|dosri)\b/i.test(clause) && pool.length === 2 && taken.has(pool[1].id) && !taken.has(pool[0].id)) return { files: [pool[0]], ambiguous: false };
    // "the one I sent first" counts across everything sent.
    if (/\bsent first|first (?:one )?i sent|pehle bheji|pehli bheji\b/i.test(clause)) {
      const from = all.filter((f) => (!wantsImage || f.kind === "image") && (!wantsVideo || f.kind === "video"));
      return { files: [from[0]], ambiguous: false };
    }
    return { files: picks.map((i) => pool[i]), ambiguous: false };
  }
  if (/\b(both|dono|donon|all|all of them|sab|saari|sari|saare|teeno|these|them|everything|any of it|all of it|all the (?:photos?|pics?|pictures?|images?|videos?|files?))\b/i.test(clause) && !/\b(this one|that one|wo wali|ye wali|woh wali|yeh wali)\b/i.test(clause)) return { files: pool, ambiguous: false };
  if (/\b(the other one|other one|the other|dusri wali|doosri wali)\b/i.test(clause)) {
    const rest = pool.filter((f) => !taken.has(f.id));
    if (rest.length === 1) return { files: rest, ambiguous: false };
  }
  // "our photo": the visitor's own, not the screenshots and samples.
  if (OUR.test(clause) && pool.length > 1) {
    const own = pool.filter((f) => !NAME_LOOKS_REF.test(f.name) && !taken.has(f.id));
    if (own.length === 1) return { files: own, ambiguous: false };
  }
  if (pool.length === 1) return { files: pool, ambiguous: false };
  // "the photos" / "videos": all of that kind.
  if (/\b(photos|pics|pictures|images|videos|clips|screenshots|tasveerein|tasveeren)\b/i.test(clause) && (wantsImage || wantsVideo)) return { files: pool, ambiguous: false };
  if (carried?.length && /\b(it|this|that|isay|ise|usay|them|unhe|inhe|wo|woh|ye|yeh)\b/i.test(clause) && !/\b(this one|that one)\b/i.test(clause)) return { files: carried, ambiguous: false };
  // One of two left after the other was talked about.
  const left = pool.filter((f) => !taken.has(f.id));
  if (left.length === 1 && taken.size) return { files: left, ambiguous: false };
  if (carried?.length && !/\b(this one|that one|wo wali|ye wali|woh wali|yeh wali)\b/i.test(clause)) return { files: carried, ambiguous: false };
  const mentions = FILE_WORDS.test(clause) || DEICTIC.test(clause) || DEICTIC.test(raw);
  return { files: null, ambiguous: mentions && pool.length > 1 };
}

/** The clause uses a distinctive word from the file's name ("the pinterest one", "sherwani wali"). */
function nameHit(clause: string, f: FileInfo): boolean {
  return nameTokens(f.name).some((t) => new RegExp(`\\b${t}s?\\b`, "i").test(clause) || new RegExp(`\\b${normalize(t).trim()}s?\\b`, "i").test(clause));
}

/** The slot a clause asks for, or null. The place named last wins ("move the mehndi pic to the baraat page", "walima stage wali photo closing pe"). */
function slotIn(clause: string, r: Recipe): Slot | null {
  const hits: { at: number; slot: Slot }[] = [];
  const add = (re: RegExp, slot: (m: RegExpMatchArray) => Slot | null) => {
    for (const m of clause.matchAll(new RegExp(re.source, "gi"))) {
      // "the mehndi photo", "walima stage wali photo": a file described by its event, not a place.
      const after = clause.slice((m.index ?? 0) + m[0].length);
      if (/^\s*(?:stage\s+|hall\s+|decor\s+|night\s+|page\s+)?(?:wali|wala|waali|ki|ka|vali)?\s*(?:photo|pic|picture|image|video|clip|one)\b/i.test(after) && !/^\s*page/i.test(after)) continue;
      const sl = slot(m);
      if (sl !== null) hits.push({ at: m.index ?? 0, slot: sl });
    }
  };
  add(/\b(mehndi|mayun|baraat|barat|rukhsati|walima|waleema|valima|nikah|dholki|engagement|mangni|aqiqah|birthday|anniversary|gala|opening ceremony)\b/, (m) => {
    const kind = parseKind(m[1]);
    const i = kind ? r.events.findIndex((e) => e.kind === kind) : -1;
    return i >= 0 ? i : null;
  });
  add(CLOSING, () => "closing");
  add(OPENING, (m) => (/^(?:first|pehla|pehli)$/i.test(m[1]) || /^(start|starting|front)$/i.test(m[1]) ? null : "opening"));
  if (hits.length) return hits.sort((a, b) => b.at - a.at)[0].slot;
  if (/\b(event page|event pages|on the card|card (?:pe|par|in|mein))\b/i.test(clause)) return 0;
  return null;
}

function defaultSlot(f: FileInfo, r: Recipe, used: Set<string>): Slot {
  if (f.kind === "video") return used.has("opening") ? (used.has("closing") ? 0 : "closing") : "opening";
  for (let i = 0; i < r.events.length; i++) if (!used.has(String(i))) return i;
  return used.has("closing") ? 0 : "closing";
}
/** A free place for a file nobody said anything about, or null (it stays unused). */
function freeSlot(f: FileInfo, r: Recipe, used: Set<string>): Slot | null {
  const s = defaultSlot(f, r, used);
  return used.has(String(s)) ? null : s;
}

const slotName = (s: Slot, r: Recipe) => (s === "opening" ? "the opening" : s === "closing" ? "the closing page" : `the ${r.events[s]?.name.en ?? "event"} page`);

/* -------------------------------------------------------------------- main */

/**
 * Handle the files in one message: those just attached and any sent before.
 * Returns the reply, the card changes, what each file now is, and the words
 * that were about something else (for the rest of the assistant).
 */
export function respondToFiles(said0: string, recipe: Recipe, ctx: FileContext): (AssistantReply & { rest: string; cardBits?: string[] }) | null {
  // "jo sab se pehle bheji thi": the first one (not "move to the top").
  const message = said0.replace(/\b(?:sab ?se|sabse)\s+(?:pehle|pehli|pehla)\b/gi, "first");
  const text = normalize(message);
  const any = ctx.attached.length > 0 || ctx.had.length > 0;
  if (!any && !DOWNLOAD.test(text)) return null;

  const wantsDownload = DOWNLOAD.test(text) && !/\b(my|our|apni|apna)\s+(?:own\s+)?(?:card|link)\b/i.test(text);
  // Downloading films or other people's files: not possible.
  if (DOWNLOAD.test(text) && !ctx.attached.length && !/\b(my|our|apni|apna)\s+(?:own\s+)?(?:card|link)\b/i.test(text)) {
    return {
      reply: "The films and designs can't be downloaded from here, and other people's files are private. Your finished card is shared as a link; the studio sends you everything you need for it.",
      actions: [],
      suggestions: [],
      rest: "",
    };
  }

  let r = recipe;
  const actions: EditorAction[] = [];
  const push = (a: EditorAction) => {
    const res = applyAll(r, [a]);
    if (res.errors.length) return false;
    r = res.recipe;
    actions.push(a);
    return true;
  };
  const updates = new Map<string, FileUpdate>();
  const said: string[] = [];
  const restParts: string[] = [];
  const taken = new Set<string>();
  const usedSlots = new Set<string>([...slotsOf(r).values()].map(String));
  const placed = slotsOf(r);
  const initial = slotsOf(recipe);
  let carried: FileInfo[] | null = null;
  let lastRole: "reference" | "use" | null = null;
  let replaced: FileInfo[] | null = null;
  let ask: string | null = null;
  const docs = ctx.attached.filter((f) => f.kind === "doc");
  /** Parts that were about files but also change the card ("inspo attached, and a gate opening"). */
  const cardBits: string[] = [];
  const clauses = clausesOf(message.trim());
  const someoneOurs = clauses.some((x) => OUR.test(normalize(x)));

  const unplace = (f: FileInfo) => {
    const at = placed.get(f.id);
    if (at === undefined) return;
    push({ type: "setMedia", slot: at, media: null });
    usedSlots.delete(String(at));
    placed.delete(f.id);
  };
  const makeRef = (f: FileInfo, clause: string) => {
    const aspects = [...new Set([...(updates.get(f.id)?.aspects ?? f.aspects ?? []), ...aspectsIn(clause)])];
    unplace(f);
    const note = [updates.get(f.id)?.note, clause].filter(Boolean).join(" · ").slice(0, 280);
    updates.set(f.id, { id: f.id, role: "reference", aspects: aspects.length ? aspects : undefined, note: note || undefined });
    taken.add(f.id);
  };
  const makeUnused = (f: FileInfo) => {
    unplace(f);
    updates.set(f.id, { id: f.id, role: "unused" });
    taken.add(f.id);
  };
  const makeUse = (f: FileInfo, slot: Slot) => {
    if (f.kind === "doc") return false;
    let s = slot;
    if (f.kind === "image" && s === "opening") s = defaultSlot({ ...f, kind: "image" }, r, usedSlots);
    const before = placed.get(f.id);
    if (before !== undefined && before !== s) {
      push({ type: "setMedia", slot: before, media: null });
      usedSlots.delete(String(before));
    }
    const ok = push({ type: "setMedia", slot: s, media: { kind: "upload", id: f.id, name: f.name, type: f.kind === "video" ? "video" : "image" } });
    if (!ok) return false;
    for (const [id, sl] of placed) {
      if (sl !== s || id === f.id) continue;
      placed.delete(id);
      if (updates.get(id)?.role === "use") updates.set(id, { id, role: "unused" });
    }
    placed.set(f.id, s);
    usedSlots.add(String(s));
    updates.set(f.id, { id: f.id, role: "use", slot: s });
    taken.add(f.id);
    if (f.kind === "image" && slot === "opening") said.push(`${label(f)} is a picture, so it went on ${slotName(s, r)}; the opening takes a video.`);
    return true;
  };

  for (const clause of clauses) {
    const c = normalize(clause);
    const t = targetsOf(c, clause, ctx, carried, taken, placed, r, initial);
    const neg = NEG_USE.test(c);
    const notRef = NOT_REF.test(c) || /\b(?:aren'?t|isn'?t|are not|is not|not)\s+(?:a\s+|just\s+)?(?:references?|inspiration|inspo)\b|\b(?:actually|is|it'?s)\s+(?:our|my)\s+own\b|\b(?:is|it'?s|they'?re)\s+ours\b/i.test(c);
    const colourFrom = COLOUR_FROM.test(c);
    const forUse = (colourFrom ? c.replace(/\b(?:use|take|pick|copy|match)\b[^,]*?\bcolou?rs?\b/gi, " ") : c)
      .replace(/\b(?:use|copy|take|keep)\s+(?:the\s+)?(?:wording|words|colou?rs?|font|fonts|layout|style|music|idea|design|theme)\b/gi, " ")
      .replace(/\b(?:just|only|sirf|bas)\s+(?:to\s+)?show(?:ing)?\b|\bto show\b|\bshow(?:ing)?\s+(?:you|the studio|what|how|the outfit)\b|\b(?:acha|achha|bura|pyara|pyaara|zabardast)\s+laga\b|\bthe (?:way|style|vibe)\b/gi, " ");
    // "the reference photo" names a file; it doesn't make one a reference.
    const cRef = c.replace(/\b(?:the|my|our|that|this|woh|wo|ye)\s+(?:reference|inspo|inspiration)(?:\s+(?:photo|pic|picture|image|video|one|wali|wala))?s?\b/gi, " ");
    const refWords = !notRef && (REF.test(cRef) || AS_REF.test(c) || neg);
    const explicitUse = !neg && !AS_REF.test(c) && USE.test(forUse);
    const dropWords = DROP.test(c);
    const drop = dropWords && !FROM_CARD.test(c) && lastRole !== "reference" && !/\b(?:just|only|sirf|bas|was|thi|tha|is)\b.{0,15}\b(?:refe?re?nce|ref|inspo)\b/i.test(c);
    const offCard = dropWords && !drop;
    const slot = slotIn(c, r);
    const pointing = FILE_WORDS.test(c) || DEICTIC.test(c) || DEICTIC.test(clause);
    let useWords = !neg && !AS_REF.test(c) && (explicitUse || notRef || (slot !== null && (pointing || carried !== null) && !colourFrom));
    if (refWords && !explicitUse && !notRef) useWords = false;
    const cardTalk = CARD_VALUE.test(c);
    if (cardTalk && refWords && !notRef) useWords = false;
    if (colourFrom && !explicitUse) useWords = false;
    const each = /\b(each|every|apne apne|apni apni|its own|their own|respective)\b/i.test(c);
    const fileTalk = t.files !== null || t.ambiguous;
    const named = t.files !== null && !FILE_NOUN.test(c) && t.files.some((f) => nameHit(c, f));
    const pointsAtFile = ctx.attached.length ? pointing : FILE_NOUN.test(c) || ordinalPicks(c, 9) !== null || named;
    let aboutFiles =
      (fileTalk && (pointsAtFile || (explicitUse && slot !== null && (carried !== null || /\b(page|pages|opening|intro|closing|ending)\b/i.test(c))) || refWords || colourFrom || dropWords || ordinalPicks(c, 9) !== null)) ||
      ((refWords || colourFrom) && (ctx.attached.length > 0 || FILE_NOUN.test(c)));
    // "make the intro the starry one", "the lantern one": the card, not a file.
    const properDeictic = /\b(this|these|ye|yeh|is (?=jaise|jaisa|jaisi|ki|ka|ke|wali|wala|tarah))\b/i.test(c);
    if (CARD_VALUE.test(c) && !FILE_NOUN.test(c) && !named && !(ctx.attached.length && (properDeictic || refWords))) aboutFiles = false;
    if (!ctx.attached.length && !FILE_NOUN.test(c) && !named && ordinalPicks(c, 9) === null && !/\b(them|both|dono|all of (?:it|them))\b/i.test(c) && !(carried && /\b(it|them|isay|ise|usay|unhe)\b/i.test(c))) aboutFiles = false;
    if (aboutFiles && !refWords && CARD_VALUE.test(c)) cardBits.push(clause.replace(/\b(?:like|jaisa|jaise|jaisi|similar to|as in)\s+(?:in\s+)?(?:this|that|the|ye|is)\s+(?:pic|photo|picture|image|video|clip|reel|card|one)\b/gi, " "));
    if (!aboutFiles) {
      restParts.push(clause);
      continue;
    }
    if (each && useWords) {
      // "put each one on its own event page": the file's name says which.
      const pool = (t.files ?? ctx.attached).filter((f) => f.kind !== "doc");
      for (const f of pool) {
        const kind = parseKind(nameTokens(f.name).join(" "));
        const i = kind ? r.events.findIndex((e) => e.kind === kind) : -1;
        makeUse(f, i >= 0 ? i : defaultSlot(f, r, usedSlots));
      }
      carried = pool;
      lastRole = "use";
      continue;
    }
    // "replace the closing photo with this new one" / "mehndi page wali photo ki jagah ye laga do".
    const swap = c.match(/\breplace\s+(.+?)\s+with\b|^(.+?)\s+(?:ki jagah|->)|\binstead of\s+(.+?)(?:,|$)/i);
    if (swap && ctx.attached.length) {
      const what = swap[1] ?? swap[2] ?? swap[3] ?? "";
      const old = targetsOf(what, what, { attached: [], had: ctx.had }, null, new Set(), placed, r, initial).files?.filter((f) => placed.has(f.id));
      const where = old?.length ? placed.get(old[0].id)! : slotIn(what, r);
      const fresh = ctx.attached.filter((f) => f.kind !== "doc");
      if (where !== null && where !== undefined && fresh.length) {
        makeUse(fresh[0], where);
        if (old?.length) replaced = old;
        carried = [fresh[0]];
        lastRole = "use";
        continue;
      }
    }
    if (replaced && /\b(old|purani|purana|previous|pehle wali|the other)\b/i.test(c) && (refWords || dropWords)) {
      if (dropWords && !refWords) replaced.forEach(makeUnused);
      else replaced.forEach((f) => makeRef(f, c));
      continue;
    }
    if (/\b(keep|rehne do|rehnay do|rehne den|rakhna)\b/i.test(c) && !refWords && slot === null && t.files?.every((f) => placed.has(f.id))) {
      t.files.forEach((f) => taken.add(f.id));
      carried = t.files;
      continue;
    }
    if (t.ambiguous && !t.files && !refWords && !useWords && !colourFrom && !dropWords) continue;
    if (t.ambiguous && !t.files) {
      if (colourFrom && /\b(this|that|ye|is)\s+(?:photo|pic|picture|image|one)\b/i.test(c) && ctx.attached.filter((f) => f.kind === "image").length > 1) {
        ask = `Which picture should I take the colours from: ${list(ctx.attached.filter((f) => f.kind === "image").map(label))}?`;
        continue;
      }
      if (refWords && !useWords) {
        // "these are for reference": every new file ("this card", with "our photo" said too: the first one).
        let pool = ctx.attached.length ? ctx.attached.filter((f) => f.kind !== "doc") : ctx.had;
        if (someoneOurs && /\b(this|that|ye|yeh|is)\b/i.test(c) && !/\b(these|those|all|both)\b/i.test(c) && pool.length > 1) pool = [pool[0]];
        pool.forEach((f) => makeRef(f, c));
        carried = pool;
        lastRole = "reference";
        continue;
      }
      ask = `Which one do you mean: ${list((ctx.attached.length ? ctx.attached : ctx.had).map(label))}? You can say “the first one”, “the video” or use the file's name.`;
      continue;
    }
    const files = t.files ?? (ctx.attached.length ? ctx.attached.filter((f) => f.kind !== "doc" || refWords) : ctx.had.slice(-1));
    carried = t.except?.length ? t.except : files;

    if (drop) {
      files.forEach(makeUnused);
      lastRole = null;
      continue;
    }
    if (offCard && !useWords) {
      for (const f of files) {
        if (updates.get(f.id)?.role === "reference" || f.role === "reference" || refWords) makeRef(f, c);
        else makeRef(f, c);
      }
      lastRole = "reference";
      continue;
    }
    // Colours taken from a picture.
    if (colourFrom) {
      const src = files.find((f) => f.colors?.length);
      if (src) {
        const [color, accent] = src.colors!;
        const l = hexToOklch(color)?.l ?? 0.5;
        if (push({ type: "setPalette", palette: { kind: "custom", color, mode: l < 0.5 ? "dark" : "light", ...(accent && accent !== color ? { accent } : {}) } }))
          said.push(`Recoloured the card from ${label(src)}, and checked every line is easy to read.`);
      }
      if (!useWords) {
        for (const f of files) if (updates.get(f.id)?.role !== "use" && !placed.has(f.id)) makeRef(f, c);
        for (const f of files) {
          const u = updates.get(f.id);
          if (u?.role === "reference" && !u.aspects?.includes("colours")) u.aspects = [...(u.aspects ?? []), "colours"];
        }
        lastRole = "reference";
        continue;
      }
    }
    if (refWords && !useWords) {
      files.forEach((f) => makeRef(f, c));
      lastRole = "reference";
      continue;
    }
    if (useWords && !files.some((f) => f.kind !== "doc")) {
      restParts.push(clause);
      continue;
    }
    if (useWords) {
      if (files.length > 1 && slot !== null) files.forEach((f, k) => makeUse(f, k === 0 ? slot : defaultSlot(f, r, usedSlots)));
      else files.forEach((f) => makeUse(f, slot ?? placed.get(f.id) ?? defaultSlot(f, r, usedSlots)));
      lastRole = "use";
      continue;
    }
    // "…the video too": same as the last thing said.
    if (ALSO.test(c) && lastRole === "use" && slot !== null) {
      files.forEach((f) => makeUse(f, slot));
      continue;
    }
    if (ALSO.test(c) && lastRole === "reference") {
      files.forEach((f) => makeRef(f, c));
      continue;
    }
    // Talked about the file, but neither "use" nor "reference": aspects still say it's a reference.
    if (aspectsIn(c).filter((a) => a !== "overall").length && slot === null && !/\b(make|change|set)\b/i.test(c)) {
      files.forEach((f) => makeRef(f, c));
      lastRole = "reference";
    } else if (c.split(/\s+/).filter(Boolean).length > 6) restParts.push(clause);
  }

  // Files attached and not talked about: the file's name decides.
  for (const f of ctx.attached) {
    if (updates.has(f.id) || f.kind === "doc") continue;
    if (ask) continue;
    if (NAME_LOOKS_REF.test(f.name)) makeRef(f, "");
    else {
      const s = freeSlot(f, r, usedSlots);
      if (s !== null) makeUse(f, s);
    }
  }

  if (ask) return { reply: ask, actions: [], suggestions: ["The first one", "The video", "Keep them as references"], rest: restParts.join(". ") };

  // The reply, file by file.
  const refs = [...updates.values()].filter((u) => u.role === "reference");
  const uses = [...updates.values()].filter((u) => u.role === "use");
  const dropped = [...updates.values()].filter((u) => u.role === "unused");
  const byId = new Map([...ctx.had, ...ctx.attached].map((f) => [f.id, f]));
  for (const u of uses) said.push(`${label(byId.get(u.id)!)} is now on ${slotName(u.slot!, r)}.`);
  if (refs.length) {
    const what = [...new Set(refs.flatMap((u) => u.aspects ?? []))].filter((a) => a !== "overall");
    const copy = refs.some((u) => /\b(copy|exactly|same as|hubahu|koi farq na|yehi card)\b/i.test(u.note ?? ""));
    const walk = refs.some((u) => /\b(walkthrough|3d)\b/i.test(u.note ?? ""));
    said.push(
      `Kept ${list(refs.map((u) => label(byId.get(u.id)!)))} as ${refs.length > 1 ? "references" : "a reference"} for the studio${what.length ? ` (the ${list(what)})` : ""}; ${refs.length > 1 ? "they" : "it"} won't show on the card.` +
        (copy ? " The studio won't copy someone else's card exactly, but they'll design yours in that spirit." : "") +
        (walk ? " For a 3D walkthrough, open the walkthrough brief: the studio quotes it separately." : ""),
    );
  }
  if (wantsDownload) said.push("The films and designs can't be downloaded from here, and other people's files are private.");
  if (dropped.length) said.push(`Removed ${list(dropped.map((u) => label(byId.get(u.id)!)))}; ${dropped.length > 1 ? "they" : "it"} won't be sent to the studio.`);
  if (docs.length && !docs.every((d) => updates.has(d.id))) said.push("I'll read the document for your details.");
  return {
    reply: said.join(" "),
    actions,
    suggestions: refs.length ? ["Use it on the card instead", "Show me other styles"] : uses.length ? ["Keep it as a reference instead", "Move it to another page"] : [],
    files: [...updates.values()],
    rest: restParts.join(". "),
    cardBits,
  };
}

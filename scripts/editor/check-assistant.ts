/**
 * The on-device assistant against the way visitors actually write: English,
 * Roman Urdu, Urdu script, typos, several requests at once, and edits to
 * gallery cards. Run: tsx scripts/editor/check-assistant.ts
 */
import { applyAll } from "@/editor/actions";
import { cleanPhrase, recall, type Lesson } from "@/editor/assistant/learning";
import { respondToDocument, respondWithRules } from "@/editor/assistant/rules";
import type { AssistantReply } from "@/editor/assistant/types";
import { fontPairs } from "@/editor/catalog";
import { composeCard, recipeFromCard, starterRecipe, type Recipe } from "@/editor/recipe";

const TODAY = new Date("2027-01-05T12:00:00");
type Out = { r: Recipe; reply: string; a: AssistantReply };

function say(r: Recipe, msg: string, first = false): Out {
  const a = respondWithRules(msg, r, { first, today: TODAY });
  let next = a.replace ?? r;
  if (a.actions.length) {
    const res = applyAll(next, a.actions);
    if (res.errors.length) throw new Error(`invalid actions for "${msg}": ${res.errors.join("; ")}`);
    next = res.recipe;
  }
  composeCard(next); // must still build
  return { r: next, reply: a.reply, a };
}
/** A conversation: the first message describes the event, the rest edit it. */
function chat(...msgs: string[]): Out {
  let out = say(starterRecipe("wedding", TODAY), msgs[0], true);
  for (const m of msgs.slice(1)) out = say(out.r, m);
  return out;
}
const nikah = () => say(starterRecipe("wedding", TODAY), "A calm navy and silver nikah for Amal and Hadi in Lahore on 16 October 2027 at 4 pm at Pearl Garden Hall", true).r;
const wedding = () => say(starterRecipe("wedding", TODAY), "Shaadi of Ayaan and Zara: mehndi 19 Nov 2027, baraat 20 Nov, walima 21 Nov in Islamabad", true).r;
const card = (slug: string) => recipeFromCard(slug)!;
const ev = (r: Recipe, kind: string) => r.events.find((e) => e.kind === kind);
const names = (r: Recipe) => `${r.people.primary.en}|${r.people.secondary?.en ?? ""}`;
const dark = (r: Recipe) => r.palette.kind === "custom" && r.palette.mode === "dark";
const nothing = (o: Out) => o.a.actions.length === 0 && !o.a.replace && !o.a.directions;

type Case = [string, () => Out, (o: Out) => boolean | string];
const cases: Case[] = [
  // ── First descriptions ──
  ["describe wedding", () => chat("Shaadi of Ayaan and Zara: mehndi 19 Nov 2027, baraat 20 Nov, walima 21 Nov in Islamabad. Royal maroon and gold please"), ({ r }) => names(r) === "Ayaan|Zara" && r.events.length === 3 && ev(r, "baraat")?.date === "2027-11-20" && r.city === "Islamabad" && dark(r)],
  ["describe roman urdu", () => chat("meri behan Hira ki mehndi hai 12 december ko karachi mein, yellow aur green colors"), ({ r }) => r.occasion === "mehndi" && r.city === "Karachi" && ev(r, "mehndi")?.date === "2027-12-12"],
  ["describe lowercase names", () => chat("nikah of sara and ali on 3rd march in lahore"), ({ r }) => names(r) === "Sara|Ali" && r.occasion === "nikah" && r.events[0].date === "2027-03-03"],
  ["describe birthday", () => chat("Daniya's 30th birthday, neon and bold, 14 Feb at 8pm"), ({ r }) => r.occasion === "birthday" && r.people.primary.en === "Daniya" && r.events[0].time === "8:00 PM"],
  ["describe corporate", () => chat("Grand opening of our new showroom for Crescent Motors on 2 April at 11am in Faisalabad"), ({ r }) => r.occasion === "corporate" && r.city === "Faisalabad" && /Crescent/.test(r.people.primary.en)],
  ["describe typo occasion", () => chat("walimah of hamza & noor on 5 may 2027"), ({ r }) => names(r) === "Hamza|Noor" && r.events.some((e) => e.kind === "waleema" && e.date === "2027-05-05")],
  ["describe aqiqah", () => chat("aqiqah of our baby boy Rayan on 9 June after jummah in Multan"), ({ r }) => r.occasion === "aqiqah" && r.people.primary.en === "Rayan" && r.city === "Multan"],
  ["describe keeps surnames", () => chat("nikah of Sidra & Hamza Raza, 9 may, Badshahi mosque lahore, saat baje"), ({ r }) => names(r) === "Sidra|Hamza Raza" && r.events[0].time === "7:00 PM" && /Badshahi Mosque/.test(r.events[0].venue)],
  ["describe asks when vague", () => chat("i want a card"), ({ a }) => !a.replace && /\?/.test(a.reply)],
  ["dr title keeps initials", () => say(nikah(), "add Dr. before Hadi"), ({ r }) => r.people.secondary?.en === "Dr. Hadi" && r.people.initials === "AH"],
  ["maroon and gold accent", () => say(nikah(), "make it deep maroon and gold"), ({ r }) => r.palette.kind === "custom" && r.palette.mode === "dark" && !!r.palette.accent],
  ["pasted lines keep each event's venue", () => chat("Shadi card details:\nDulha: Faizan\nDulhan: Komal\nMehndi: 25 March 2027, 8 PM, Sialkot\nBaraat: 27 March 2027, 7 PM, Shalimar Marquee, Sialkot\nWalima: 28 March 2027, 1 PM, same marquee"), ({ r }) => names(r) === "Faizan|Komal" && r.events[0].venue === "Venue name" && r.events[1].venue === "Shalimar Marquee" && r.events[2].venue === "Shalimar Marquee" && r.events[2].time === "1:00 PM"],
  ["correction applied once", () => say(wedding(), "baraat time 8 baje... nahi nahi, 9 baje"), ({ r, a }) => r.events.find((e) => e.kind === "baraat")!.time === "9:00 PM" && !/8:00/.test(a.reply)],
  ["a written-out date isn't a phone number", () => chat("Engagement — Waqas & Anum — 2027-02-21, 19:00, Avari Towers Karachi"), ({ r }) => r.events[0].date === "2027-02-21" && r.events[0].time === "7:00 PM"],
  ["only one event stays", () => say(wedding(), "cancel walima and baraat, only mehndi stays"), ({ r }) => r.events.length === 1 && r.events[0].kind === "mehndi"],
  ["light, not dark", () => say(wedding(), "the colours should be light not dark"), ({ r }) => r.palette.kind === "custom" && r.palette.mode === "light"],
  ["a retracted idea is dropped", () => say(wedding(), "put mehndi at the end, after walima? no actually just change its date to 22 nov"), ({ r }) => r.events.find((e) => e.kind === "mehndi")!.date === "2027-11-22" && r.events.length === 3],
  ["walkthrough hands over a filled brief", () => say(wedding(), "can we also get a 3d walkthrough like lantern journey?"), ({ a }) => a.brief?.kind === "cinematic" && a.brief.values.name === "Ayaan & Zara" && a.brief.values.firstDate === "2027-11-19" && !(a.brief.values.extras as string[]).includes("Your names in lanterns")],
  ["first message walkthrough doesn't build a card", () => chat("3D walkthrough invitation for Laraib and Hamid's nikah on 20 March 2027 in Lahore"), ({ a }) => a.brief?.kind === "cinematic" && !a.replace && a.brief.values.occasion === "Nikah"],
  ["office tour goes to the website brief", () => chat("virtual tour of our office for Northgate Builders, Lahore"), ({ a }) => a.brief?.kind === "website" && a.brief.values.business === "Northgate Builders" && a.brief.values.style === "Cinematic 3D"],
  ["describe urdu script", () => chat("عائشہ اور عمر کا نکاح ۱۵ اکتوبر کو لاہور میں"), ({ r }) => r.occasion === "nikah" && r.city === "Lahore" && !!r.people.primary.ur],

  // ── Names ──
  ["names change", () => say(nikah(), "change the names to Hiba and Saad"), ({ r }) => names(r) === "Hiba|Saad"],
  ["names lowercase", () => say(nikah(), "names are hiba and saad"), ({ r }) => names(r) === "Hiba|Saad"],
  ["names bride groom", () => say(nikah(), "bride is Mahnoor, groom is Faraz"), ({ r }) => names(r) === "Mahnoor|Faraz"],
  ["names couple", () => say(nikah(), "the couple is Iqra & Usman"), ({ r }) => names(r) === "Iqra|Usman"],
  ["names roman urdu", () => say(nikah(), "naam Hiba aur Saad kar dein"), ({ r }) => names(r) === "Hiba|Saad"],
  ["names urdu spelling", () => say(nikah(), "امل اور ہادی"), ({ r }) => r.people.primary.ur === "امل" && r.people.secondary?.ur === "ہادی"],
  ["names spelled wrong", () => say(nikah(), "Amal is spelled Aamal"), ({ r }) => r.people.primary.en === "Aamal" && r.people.secondary?.en === "Hadi"],

  // ── Dates, times, venues ──
  ["move date", () => say(wedding(), "move the mehndi to 12 November"), ({ r }) => ev(r, "mehndi")?.date === "2027-11-12" && r.events.length === 3],
  ["date slash", () => say(nikah(), "date is 18/10/2027"), ({ r }) => r.events[0].date === "2027-10-18"],
  ["postpone", () => say(wedding(), "baraat postponed to 22nd November"), ({ r }) => ev(r, "baraat")?.date === "2027-11-22"],
  ["roman urdu date", () => say(wedding(), "walima 25 november ko hai"), ({ r }) => ev(r, "waleema")?.date === "2027-11-25" && r.events.length === 3],
  ["time", () => say(nikah(), "time 7:30 pm"), ({ r }) => r.events[0].time === "7:30 PM"],
  ["time for event", () => say(wedding(), "walima starts at 8pm"), ({ r }) => ev(r, "waleema")?.time === "8:00 PM"],
  ["time no space", () => say(nikah(), "make it 6pm"), ({ r }) => r.events[0].time === "6:00 PM"],
  ["venue", () => say(wedding(), "the baraat is at Zarnigar Grand Marquee, Multan"), ({ r }) => ev(r, "baraat")?.venue === "Zarnigar Grand Marquee"],
  ["venue lowercase", () => say(nikah(), "venue is royal palm golf club"), ({ r }) => /royal palm golf club/i.test(r.events[0].venue)],
  ["venue home", () => say(nikah(), "it's at our home"), ({ r }) => /home/i.test(r.events[0].venue) || "venue not set"],
  ["address", () => say(nikah(), "address: House 12, Street 4, F-7/2"), ({ r }) => /House 12/.test(r.events[0].address ?? "")],
  ["city", () => say(nikah(), "actually it's in Karachi"), ({ r }) => r.city === "Karachi" && r.events[0].city === "Karachi"],
  ["add event", () => say(nikah(), "add a walima on 18 October at 8 pm"), ({ r }) => ev(r, "waleema")?.date === "2027-10-18" && ev(r, "waleema")?.time === "8:00 PM"],
  ["add dholki", () => say(wedding(), "also add a dholki on 15 nov"), ({ r }) => ev(r, "dholki")?.date === "2027-11-15" && r.events[0].kind === "dholki"],
  ["remove event", () => say(wedding(), "we don't need the mehndi, remove it"), ({ r }) => !ev(r, "mehndi") && r.events.length === 2],
  ["remove roman", () => say(wedding(), "mehndi hata dein"), ({ r }) => !ev(r, "mehndi")],
  ["rsvp", () => say(nikah(), "rsvp by 1 October"), ({ r }) => r.rsvp?.deadline === "2027-10-01"],
  ["dress code", () => say(wedding(), "dress code for mehndi is yellow and green"), ({ r }) => /yellow and green/i.test(ev(r, "mehndi")?.dressCode?.en ?? "")],

  // ── Words ──
  ["headline exact", () => say(nikah(), "Make the headline say: Written in the stars"), ({ r }) => r.headline.en === "Written in the stars"],
  ["headline quotes", () => say(nikah(), 'change the title to "Two hearts, one promise"'), ({ r }) => r.headline.en === "Two hearts, one promise"],
  ["message", () => say(nikah(), "the message should be: Join us as we begin our forever"), ({ r }) => r.wording.body.en === "Join us as we begin our forever"],
  ["formal", () => say(nikah(), "make the wording more formal and respectful"), ({ r }) => r.tone === "formal"],
  ["fun wording", () => say(nikah(), "make the text fun"), ({ r }) => r.tone === "playful"],
  ["tone only phrase", () => say(nikah(), "message should be warm"), ({ r }) => r.tone === "warm"],
  ["host line", () => say(nikah(), "from the families of Amal and Hadi should be on top"), (o) => o.a.actions.length > 0 || "nothing"],
  ["urdu first", () => say(nikah(), "card urdu mein kar dein"), ({ r }) => r.locale.default === "ur"],
  ["urdu script locale", () => say(nikah(), "کارڈ اردو میں کر دیں"), ({ r }) => r.locale.default === "ur"],
  ["english only", () => say(nikah(), "english only please"), ({ r }) => r.locale.default === "en" && !r.locale.bilingual],

  // ── Look ──
  ["colour", () => say(nikah(), "make it emerald green and gold, elegant"), ({ r }) => r.palette.kind === "custom" && r.palette.color === "#145C43"],
  ["maroon dark", () => say(nikah(), "maroon please"), ({ r }) => dark(r)],
  ["darker", () => say(card("rang-mahal"), "can it be darker, like a night mehndi?"), ({ r }) => dark(r)],
  ["lighter", () => say(nikah(), "too dark, make it lighter"), ({ r }) => r.palette.kind === "custom" && r.palette.mode === "light"],
  ["pastel", () => say(nikah(), "soft pastel pink"), ({ r }) => r.palette.kind === "custom" && r.palette.mode === "light"],
  ["hex", () => say(nikah(), "use #1F4E79"), ({ r }) => r.palette.kind === "custom" && r.palette.color === "#1F4E79"],
  ["roman colour", () => say(nikah(), "rang laal kar dein"), ({ r }) => r.palette.kind === "custom" && hue(r) === "red"],
  ["original colours", () => say(say(nikah(), "make it purple").r, "go back to the original colours"), ({ r }) => r.palette.kind === "base"],
  ["royal font", () => say(nikah(), "use a more royal font"), ({ r }) => ["playfair-mulish", "cinzel-lora", "poiret-josefin"].includes(fontId(r))],
  ["script font", () => say(nikah(), "i want a handwritten script font"), ({ r }) => ["pinyon-manrope", "greatvibes-jost"].includes(fontId(r))],
  ["named font", () => say(nikah(), "use Cinzel"), ({ r }) => fontId(r) === "cinzel-lora"],
  ["more elegant", () => say(nikah(), "make it more elegant"), (o) => o.a.actions.some((x) => x.type === "setFonts")],
  ["prettier", () => say(nikah(), "make it prettier"), (o) => !nothing(o) || "no change"],
  ["style by name", () => say(nikah(), "try the Sitara style"), ({ r }) => r.base === "sitara"],
  ["other styles", () => say(nikah(), "show me other designs"), (o) => (o.a.directions?.length ?? 0) === 3],
  ["new theme", () => say(nikah(), "generate a new theme"), (o) => o.a.actions.some((x) => x.type === "setPalette")],

  // ── Opening, animation, music, sections, layout, media ──
  ["entrance", () => say(nikah(), "open with curtains please"), ({ r }) => r.entrance === "curtain"],
  ["entrance seal", () => say(nikah(), "wax seal opening"), ({ r }) => r.entrance === "seal"],
  ["no music", () => say(nikah(), "no music"), ({ r }) => r.music === "off"],
  ["music mood", () => say(nikah(), "play some festive music"), ({ r }) => !!r.music && r.music !== "off"],
  ["music roman", () => say(nikah(), "gaana band kar dein"), ({ r }) => r.music === "off"],
  ["fireworks", () => say(nikah(), "add fireworks animation"), ({ r }) => r.visual === "fireworks"],
  ["petals", () => say(nikah(), "add falling petals"), ({ r }) => r.motif === "petals"],
  ["hide countdown", () => say(nikah(), "remove the countdown"), ({ r }) => r.sections.countdown === false],
  ["hide blessing", () => say(nikah(), "no bismillah page"), ({ r }) => r.sections.blessing === false],
  ["events first", () => say(card("gulnar"), "show the events first, before the countdown and the bismillah"), ({ r }) => r.layout?.order[0] === "events"],
  ["schedules together", () => say(wedding(), "put all the schedules together on one page"), ({ r }) => r.layout?.schedules === "together"],
  ["different film", () => say(card("gulnar"), "use the Sitara opening film instead"), ({ r }) => r.media.opening?.kind === "library" && /sitara/.test(r.media.opening.id)],
  ["no film", () => say(card("gulnar"), "remove the opening video"), ({ r }) => r.media.opening?.kind === "none"],
  ["tap label", () => say(card("gulnar"), "change the 'Pull the ribbon' text to 'Open our invitation'"), ({ r }) => JSON.stringify(r.texts).includes("Open our invitation")],

  // ── Edits to gallery cards keep the design ──
  ["gallery names", () => say(card("noor-e-safar"), "put our names in: Hiba and Saad"), ({ r }) => names(r) === "Hiba|Saad" && r.base === "noor-e-safar"],
  ["gallery date", () => say(card("sehra"), "change the baraat date to 4 December 2027"), ({ r }) => ev(r, "baraat")?.date === "2027-12-04" && r.base === "sehra"],
  ["gallery colour keeps names", () => { const g = say(card("sitara"), "names are Hiba and Saad").r; return say(g, "make it emerald"); }, ({ r }) => names(r) === "Hiba|Saad"],

  // ── Several things at once ──
  ["multi", () => say(nikah(), "make it emerald, formal wording, open with curtains and no music"), ({ r }) => r.palette.kind === "custom" && r.tone === "formal" && r.entrance === "curtain" && r.music === "off"],
  ["multi edit", () => say(wedding(), "move the mehndi to 18 november at 7pm at Genda Bagh Farmhouse"), ({ r }) => ev(r, "mehndi")?.date === "2027-11-18" && ev(r, "mehndi")?.time === "7:00 PM" && /Genda Bagh/.test(ev(r, "mehndi")!.venue)],

  // ── Things it must not do ──
  ["own photo", () => say(nikah(), "can I put our couple photo on the nikah page?"), ({ reply }) => /paperclip|Media tab/i.test(reply) || reply],
  ["own video", () => say(nikah(), "i have our own video for the opening"), ({ reply }) => /paperclip|Media tab/i.test(reply) || reply],
  ["price", () => say(nikah(), "how much will this cost?"), ({ reply }) => (/quote/i.test(reply) && !/\b(rs|pkr)\b|\d{3,}/i.test(reply)) || reply],
  ["delivery", () => say(nikah(), "can you finish it by next week?"), ({ reply }) => /studio|confirm/i.test(reply) || reply],
  ["website wish", () => say(nikah(), "we also want a full wedding website with RSVP and a gallery"), (o) => o.a.actions.some((x) => x.type === "addWish")],
  ["phone number", () => say(nikah(), "my number is 0300 1234567, please call me"), ({ reply, a }) => (!/0300|1234567/.test(reply + JSON.stringify(a.actions)) && /Send/i.test(reply)) || reply],
  ["hadith", () => say(nikah(), "add a hadith about marriage on the first page"), ({ reply }) => /blessing|studio/i.test(reply) || reply],
  ["thanks", () => say(nikah(), "thank you!"), (o) => (nothing(o) && !/didn't catch/i.test(o.reply)) || o.reply],
  ["hello", () => say(nikah(), "hi"), (o) => (nothing(o) && !/didn't catch/i.test(o.reply)) || o.reply],
  ["undo", () => say(nikah(), "undo that"), ({ reply }) => /Undo/i.test(reply) || reply],
  ["how to send", () => say(nikah(), "how do I send this to the studio?"), ({ reply }) => /Send/i.test(reply) || reply],
  ["gibberish", () => say(nikah(), "asdkjh qwe"), (o) => nothing(o)],
  ["no rebuild on long edit", () => say(wedding(), "the walima will be on 23 November and it will be a lunch at 1 pm in Islamabad Club"), ({ r }) => names(r) === "Ayaan|Zara" && ev(r, "waleema")?.date === "2027-11-23"],
];

function fontId(r: Recipe) {
  return fontPairs.find((p) => p.display === r.fonts?.display)?.id ?? "";
}
function hue(r: Recipe) {
  const c = r.palette.kind === "custom" ? r.palette.color : "";
  return /^#(B3261E|8E1B2C|C62828|D32F2F)/i.test(c) ? "red" : c;
}

// Documents.
const docCases: Case[] = [
  ["doc first", () => { const a = respondToDocument("plan.txt", "Mehndi of Sana and Bilal on Friday 12 November 2027 at 7 pm at Genda Bagh Farmhouse, Multan. Dress code: yellow and green.", starterRecipe("wedding", TODAY), { first: true, today: TODAY }); return { r: a.replace!, reply: a.reply, a }; }, ({ r }) => names(r) === "Sana|Bilal" && r.events[0].date === "2027-11-12" && /Genda Bagh/.test(r.events[0].venue)],
  ["doc later", () => { const a = respondToDocument("venue.txt", "Walima: 21 November 2027, 8 pm, Serena Hotel, Islamabad", wedding(), { today: TODAY }); return { r: applyAll(wedding(), a.actions).recipe, reply: a.reply, a }; }, ({ r }) => ev(r, "waleema")?.venue === "Serena Hotel" && ev(r, "mehndi")?.date === "2027-11-19"],
];

// Learning: a phrase it missed, then taught by the visitor, works next time (and similar wordings too).
const taught: Lesson[] = [{ phrase: "make it look like a darbar", actions: [{ type: "setPalette", palette: { kind: "custom", color: "#6B1A26", mode: "dark" } }, { type: "setFonts", pair: "cinzel-lora" }], at: 0, uses: 0 }];
const learnCases: Case[] = [
  ["learn: missed first", () => say(nikah(), "make it look like a darbar"), (o) => o.a.missed === true || nothing(o) || "should not guess"],
  ["learn: recalled", () => { const a = respondWithRules("make it look like a darbar", nikah(), { lessons: taught, today: TODAY }); return { r: applyAll(nikah(), a.actions).recipe, reply: a.reply, a }; }, ({ r, a }) => (dark(r) && a.learnedFrom === taught[0].phrase) || "not recalled"],
  ["learn: similar wording", () => { const a = respondWithRules("please make it look like darbar", nikah(), { lessons: taught, today: TODAY }); return { r: nikah(), reply: a.reply, a }; }, ({ a }) => a.learnedFrom === taught[0].phrase || "not recalled"],
  ["learn: unrelated not recalled", () => { const a = respondWithRules("add a walima on 18 October", nikah(), { lessons: taught, today: TODAY }); return { r: nikah(), reply: a.reply, a }; }, ({ a }) => !a.learnedFrom || "wrongly recalled"],
  ["learn: phrase cleaned", () => ({ r: nikah(), reply: cleanPhrase("call me on 0300 1234567 or a@b.com about the 12th"), a: { reply: "", actions: [], suggestions: [] } }), ({ reply }) => (!/\d|@/.test(reply)) || reply],
  ["learn: recall exact helper", () => ({ r: nikah(), reply: String(recall("darbar look please", taught)?.phrase ?? ""), a: { reply: "", actions: [], suggestions: [] } }), ({ reply }) => reply !== "" || "helper missed"],
];

let fail = 0;
for (const [name, run, ok] of [...cases, ...docCases, ...learnCases]) {
  let res: boolean | string;
  let o: Out | undefined;
  try {
    o = run();
    res = ok(o);
  } catch (e) {
    res = `threw: ${(e as Error).message}`;
  }
  if (res !== true) {
    fail++;
    console.log(`✗ ${name}: ${typeof res === "string" ? res.slice(0, 200) : "wrong result"}${o ? `\n    reply: ${o.reply.slice(0, 160)}\n    actions: ${JSON.stringify(o.a.actions).slice(0, 220)}` : ""}`);
  }
}
const total = cases.length + docCases.length + learnCases.length;
console.log(`\n${total - fail}/${total} assistant cases pass.`);
if (fail) process.exit(1);

import type { EntranceKind, LayoutBlock } from "@/engine/schema";
import { defaultLayoutOrder } from "@/engine/schema";
import { applyAll, type EditorAction } from "../actions";
import { directions, entrances, fontPairs, motifs, musicTracks, occasions, scenes, type Mood } from "../catalog";
import { hexToOklch } from "../color";
import { darkWanted, parseCity, parseColours, parseDates, parseKind,
  parseAddress, parseKinds, parseMoods, parseNames, parseOccasion, parseTime, parseTone, parseVenue, rankDirections, recipeFromSentence } from "../intent";
import { mediaLibrary } from "../media";
import { textEntries } from "../paths";
import { composeCard, initialsOf, type Recipe } from "../recipe";
import { briefFromChat, briefReply, WALKTHROUGH } from "./brief";
import { respondToFiles, type FileContext } from "./files";
import { OPENERS, pick, STUDIO_ONLY, TOPICS } from "./knowledge";
import { recall, type Lesson } from "./learning";
import { hasContact, normalize, stripContact, titleCase, urduNames } from "./language";
import { genderOf, lookupName } from "../names";
import type { AssistantReply } from "./types";

/**
 * The on-device assistant. No network, no model, no limits: it reads what the
 * visitor wrote (English, Roman Urdu or Urdu script), turns every request in
 * the message into typed EditorActions, and answers like a designer who knows
 * the collection and Pakistani events well. Anything it can't do becomes a
 * wish for the studio, never a pretend answer.
 */

export type RuleOptions = { first?: boolean; today?: Date; lessons?: Lesson[] };

const urduScript = /[؀-ۿ]/;
const fmtDay = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const fmtFull = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const isoToday = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;

const SECTION_WORDS: [RegExp, "blessing" | "scratch" | "countdown" | "schedule" | "farewell" | "rsvp"][] = [
  [/\b(blessing|bismillah)( page)?\b/i, "blessing"],
  [/\b(scratch( card)?|reveal)\b/i, "scratch"],
  [/\bcount ?down\b/i, "countdown"],
  [/\b(schedule|timeline|programme|program|itinerary)\b/i, "schedule"],
  [/\b(farewell|thank you page|goodbye page|goodbye|alvida|closing page|last page)\b/i, "farewell"],
  [/\b(rsvp|reply form|attendance form)\b/i, "rsvp"],
];

const ENTRANCE_WORDS: [RegExp, EntranceKind][] = [
  [/\bcurtains?\b/i, "curtain"],
  [/\b(wax )?seal\b/i, "seal"],
  [/\b(jharoka|shutters?|window)\b/i, "jharoka"],
  [/\bribbon\b/i, "ribbon"],
  [/\b(scroll|parchment|nikahnama)\b/i, "scroll"],
  [/\b(lantern|kandeel|qandeel)\b/i, "lantern"],
  [/\b(bloom|flower|petals?|petals? burst)\b/i, "petals"],
  [/\b(gate|doors?)\b/i, "gate"],
  [/\b(stars|starry|night sky|starfield|star field)\b/i, "starfield"],
];

const SCENE_WORDS: [RegExp, (typeof scenes)[number]["id"]][] = [
  [/\bfireworks?\b/i, "fireworks"],
  [/\b(kaleidoscope|mirror.?work|truck art)\b/i, "kaleidoscope"],
  [/\b(rings?|bangles?)\b/i, "sketch-rings"],
  [/\b(arch|gold ink|calligraph\w*)\b/i, "lineart-arch"],
  [/\b(mobile|crib|paper.?cut)\b/i, "papercut-mobile"],
  [/\b(sketch|pencil|couple drawing)\b/i, "sketch-couple"],
  [/\bblueprint\b/i, "blueprint"],
  [/\b(building blocks|house build|isometric)\b/i, "isometric-house"],
];

const LAYOUT_WORDS: [RegExp, LayoutBlock][] = [
  [/\b(blessing|bismillah)\b/i, "blessing"],
  [/\b(scratch|reveal)\b/i, "scratch"],
  [/\bcount ?down\b/i, "countdown"],
  [/\b(events?|event pages?|details)\b/i, "events"],
  [/\b(farewell|thank you|goodbye|closing page)\b/i, "farewell"],
];

/** Curated palettes for "a new theme" / "surprise me". */
const THEMES: { color: string; mode: "light" | "dark"; mood: Mood }[] = [
  { color: "#6B1A26", mode: "dark", mood: "royal" }, { color: "#145C43", mode: "dark", mood: "elegant" }, { color: "#16264C", mode: "dark", mood: "dreamy" },
  { color: "#E7CF94", mode: "light", mood: "elegant" }, { color: "#E7A4B4", mode: "light", mood: "romantic" }, { color: "#7C9474", mode: "light", mood: "calm" },
  { color: "#5E3B8C", mode: "dark", mood: "royal" }, { color: "#E4B416", mode: "light", mood: "festive" }, { color: "#0E7C7B", mode: "dark", mood: "modern" },
  { color: "#9CC0EA", mode: "light", mood: "calm" }, { color: "#B65B3C", mode: "light", mood: "warm" }, { color: "#2E3035", mode: "dark", mood: "minimal" },
];

const bestFont = (m: Mood, current?: string) => fontPairs.filter((p) => p.moods.includes(m)).find((p) => p.display !== current) ?? fontPairs.find((p) => p.moods.includes(m));
const bestTrack = (m: Mood) => musicTracks.find((t) => t.moods[0] === m) ?? musicTracks.find((t) => t.moods.includes(m));
const kindLabel = (r: Recipe, kind: string) => r.events.find((e) => e.kind === kind)?.name.en ?? kind[0].toUpperCase() + kind.slice(1);

/**
 * A message that may come with files (or talk about files sent before): the
 * files are handled first, and whatever else was said goes to the card rules.
 */
export function respondWithFiles(message: string, recipe: Recipe, opts: RuleOptions & { files: FileContext }): AssistantReply {
  const hasFiles = opts.files.attached.length > 0 || opts.files.had.length > 0;
  // Card changes said in the same breath as a file ("inspo attached, and a gate opening"), kept only when safe.
  const SAFE = new Set(["setEntrance", "setMotif", "setMusic", "setSection", "setTone", "setEvent", "setPeople", "setVisual", "setFonts", "setLocale", "setCity", "setLayout", "addEvent", "removeEvent"]);
  const OTHERS = /\b(cousin|friend|sister'?s|brother'?s|her|his|their|someone|behen|bhai|khala|phuppo|last year)\b/i;
  const extras = (bits: string[] | undefined, base: Recipe, done: EditorAction[]) => {
    const out: EditorAction[] = [];
    const said: string[] = [];
    let r = base;
    for (const bit of bits ?? []) {
      const a = respondWithRules(bit, r, { ...opts, first: false });
      if (a.missed || a.replace) continue;
      const keep = a.actions.filter((x) => SAFE.has(x.type) && !(x.type === "setPeople" && OTHERS.test(bit)) && !done.some((d) => d.type === x.type && JSON.stringify(d) === JSON.stringify(x)));
      if (!keep.length) continue;
      const res = applyAll(r, keep);
      if (res.errors.length) continue;
      r = res.recipe;
      out.push(...keep);
      said.push(a.reply);
    }
    return { actions: out, reply: said.join(" ") };
  };

  if (opts.first && hasFiles) {
    // A first description: build the card from the words that aren't about files, then place the files on it.
    const probe = respondToFiles(message, recipe, opts.files);
    const words = probe?.rest && probe.rest.split(/\s+/).length >= 4 ? `${probe.rest}. ${(probe.cardBits ?? []).join(". ")}` : message;
    const built = respondWithRules(words, recipe, opts);
    const base = built.replace ?? applyAll(recipe, built.actions).recipe;
    const again = respondToFiles(message, base, opts.files);
    if (!again) return built;
    let placed = applyAll(base, again.actions).recipe;
    const more = extras([...(again.cardBits ?? []), ...(again.rest ? [again.rest] : [])], placed, built.actions);
    placed = applyAll(placed, more.actions).recipe;
    const reply = [built.reply, again.reply].filter(Boolean).join(" ");
    return built.replace
      ? { ...built, replace: placed, reply, files: again.files }
      : { ...built, actions: [...built.actions, ...again.actions, ...more.actions], reply, files: again.files };
  }
  const f = respondToFiles(message, recipe, opts.files);
  if (!f) return respondWithRules(message, recipe, opts);
  const after = applyAll(recipe, f.actions).recipe;
  const bits = extras(f.cardBits, after, []);
  const after2 = applyAll(after, bits.actions).recipe;
  const filler = /^[\s\p{P}\p{Emoji_Presentation}]*((hi|hello|salaam|salam|aoa|please|pls|plz|thanks|thank you|shukriya|here|here it is|here you go|see|dekho|dekhein|ye|yeh|this|these|ok|okay|and|aur|also|bhi)[\s\p{P}\p{Emoji_Presentation}]*)*$/iu;
  const rest = f.rest.trim();
  const { rest: _r, cardBits: _c, ...base } = f;
  void _r;
  void _c;
  if (!rest || filler.test(rest)) {
    return { ...base, actions: [...f.actions, ...bits.actions], reply: [f.reply, bits.reply].filter(Boolean).join(" ") };
  }
  // Something else was asked as well ("…and make the names Laraib & Hamid").
  const more = respondWithRules(rest, after2, opts);
  // Don't explain how to upload to someone who just did.
  const understood = !more.missed && !(f.files?.length && /paperclip/i.test(more.reply));
  return {
    ...more,
    reply: [f.reply, bits.reply, understood ? more.reply : ""].filter(Boolean).join(" ") || more.reply,
    actions: [...f.actions, ...bits.actions, ...(more.replace ? [] : more.actions)],
    suggestions: more.suggestions.length && understood ? more.suggestions : f.suggestions,
    files: f.files,
    missed: f.files?.length || f.actions.length || bits.actions.length ? undefined : more.missed,
  };
}

export function respondWithRules(message: string, recipe: Recipe, opts: RuleOptions = {}): AssistantReply {
  const today = opts.today ?? new Date();
  const raw = message.trim().slice(0, 1200);
  if (!raw) return { reply: "Tell me about your event: who, what, when and where, and the feeling you want.", actions: [], suggestions: ["A nikah in Lahore", "A fun mehndi", "A birthday party"] };

  const contact = hasContact(raw);
  const typed = selfCorrect(stripContact(raw));
  const original = opts.first ? typed : retract(typed);
  const s = selfCorrect(normalize(original));

  // A 3D walkthrough (like Lantern Journey, or a tour of an office): the studio makes it, so hand over a filled-in brief.
  if (WALKTHROUGH.test(s)) {
    const brief = briefFromChat(s, original, recipe, !!opts.first, today);
    const wish: EditorAction[] = opts.first ? [] : [{ type: "addWish", text: `3D walkthrough: ${original.trim().slice(0, 280)}` }];
    return { reply: briefReply(brief, !!opts.first, s), actions: wish, suggestions: [], brief };
  }

  // Small talk and questions on a fresh card are answered, not turned into a card.
  const topic = TOPICS.find((t) => t.when.test(s));
  if (topic === TOPICS[0] || topic?.stop) return topicReply(topic.answer(recipe, s), recipe, s); // rule changes, rulings, others' data: answer only
  if (opts.first && topic && !parseOccasion(s)) return topicReply(topic.answer(recipe, s), recipe, s);

  // 1. A description of a whole event → build the card from it.
  if (opts.first || startsOver(s, recipe)) return describe(s, original, today);

  // Undo / redo by chat.
  // "nahi yeh pasand nahi aya, undo karo": only the undo is an instruction.
  const bareUndo = s.replace(/\b(no|nahi|nahin|yeh|ye|this|that|it|pasand|aya|ayi|didn'?t like|don'?t like|i|not nice|bad|ugly|please|karo|make|do|now|just|okay|ok|hmm|sorry)\b/gi, " ").replace(/[^\p{L}]+/gu, " ").trim();
  const undoTalk = /^\s*(?:ctrl|cmd|control|command)[\s+-]*z\s*$/i.test(s) || /^\s*(?:oops,?\s*)?(?:scratch that|my bad)?[\s,—–-]*undo (?:the |that |my )?(?:last )?(?:change|edit|one|it|that)?[\s!.]*$/i.test(s) || /\b(?:pichla|pichhla|pichli|pehle|pehla|previous|purana)\s+(?:wala|wali|one|version)?\s*(?:zyada|zada|bohat|bahut|much|more)?\s*(?:better|acha|achha|accha)\b.{0,30}\b(?:wapis|wapas|undo|revert|back)\b/i.test(s) || /^\s*undo\b[,.!]?\s*(?:(?:that|the|my|it|this)\b.{0,40}\b(?:wrong|mistake|galat|bad))?[\s!.]*$/i.test(s) || /\b(?:pehle|pichla|pichhla|previous|purana|old)\s+(?:wala|wali|one|version)?\s*(?:better|acha|achha)\b.{0,30}\b(?:wapis|wapas|undo|revert|back)\b/i.test(s);
  if (/^\s*(undo|undo (that|it|this|the last( change)?)|take (that|it) back|revert( that| it)?|go back( one step)?|that'?s wrong,? undo)[\s!.]*$/i.test(s) || bareUndo === "undo" || undoTalk) return { reply: "Undone. Say “redo” if you want it back.", actions: [], suggestions: ["Redo"], undo: "undo" };
  if (/^\s*(redo|redo (that|it)|bring it back|put it back)[\s!.]*$/i.test(s)) return { reply: "Redone.", actions: [], suggestions: ["Undo"], undo: "redo" };

  // "names ulte kar do", "Zara ka naam pehle", "bride's name first": the same two names, the other way round.
  const order = /\b(?:names?\s+(?:ulte|ulta|ultay|swap|switch|reverse|around)|(?:swap|switch|reverse|flip)\s+(?:the\s+)?(?:names?|order)|names?\s+(?:the\s+)?other way)\b/i.test(s)
    ? "swap"
    : (/\b([A-Za-z]+)\s+(?:ka|ki)\s+(?:naam|name)\s+(?:pehle|pehla|first|upar)\b|\b([A-Za-z]+)'?s?\s+name\s+(?:first|on top|before)\b/i.exec(s)?.slice(1).find(Boolean) ?? null);
  if (order && recipe.people.secondary) {
    const who = order === "swap" ? "secondary" : [["primary", recipe.people.primary], ["secondary", recipe.people.secondary]].find(([, p]) => (p as { en: string }).en.toLowerCase().startsWith(order.toLowerCase()))?.[0] ?? (/^(bride|dulhan|groom|dulha)$/i.test(order) ? (genderOf(recipe.people.secondary.en.split(" ")[0]) === (/^(bride|dulhan)$/i.test(order) ? "f" : "m") ? "secondary" : "primary") : null);
    if (who === "secondary") {
      const a = recipe.people.secondary, b = recipe.people.primary;
      return { reply: `${pick(OPENERS, raw)} It now reads ${a.en} & ${b.en}.`, actions: [{ type: "setPeople", primary: a, secondary: b }], suggestions: ["Undo"] };
    }
    if (who === "primary") return { reply: `${recipe.people.primary.en}'s name is already first.`, actions: [], suggestions: [] };
  }

  // 2. Something this visitor taught me before.
  const lesson = opts.lessons?.length ? recall(raw, opts.lessons) : null;
  if (lesson) {
    return {
      reply: `${pick(OPENERS, raw)} I did what you showed me last time for “${lesson.phrase}”.`,
      actions: lesson.actions,
      suggestions: ["Undo", "Show me other styles"],
      learnedFrom: lesson.phrase,
    };
  }

  const ctx = new Turn(recipe, s, original, today);
  ctx.run();

  if (contact) ctx.say.unshift("I've left your number out of the card. The studio collects contact details privately when you press Send.");
  if (!ctx.actions.length && !ctx.directions) {
    if (contact) return { reply: ctx.say.join(" ") + " Anything you'd like to change on the card?", actions: [], suggestions: ["How do I send it?"] };
    if (ctx.special) return ctx.special;
    if (ctx.say.length) return { reply: ctx.say.join(" "), actions: [], suggestions: [...ctx.suggestions].slice(0, 3) };
    if (topic) return topicReply(topic.answer(recipe, s), recipe, s);
    return miss(s, recipe);
  }
  const out = ctx.reply();
  // "change the time to 4:30, and how much is this?": do the change, and answer the question too.
  const q = TOPICS.find((t) => t.also && t.when.test(s));
  if (q) out.reply = `${out.reply} ${q.answer(recipe, s).reply}`;
  return out;
}

function topicReply(a: { reply: string; suggestions?: string[]; offerStyles?: boolean }, r: Recipe, s: string): AssistantReply {
  const dirs = a.offerStyles ? rankDirections(r.occasion, parseMoods(s), parseColours(s), darkWanted(s)).slice(0, 3).map((d) => d.slug) : undefined;
  return { reply: a.reply, actions: [], suggestions: a.suggestions ?? [], directions: dirs };
}

/** A clearly new event on a card already started ("start over: a mehndi for…"). */
function startsOver(s: string, r: Recipe): boolean {
  if (/\b(start over|start again|new card|new invitation|from scratch|another card|different event)\b/i.test(s)) return true;
  const occ = parseOccasion(s);
  const n = parseNames(s, occ);
  const current = [r.people.primary.en, r.people.secondary?.en].join("|").toLowerCase();
  const editing = /\b(add|another|also|change|instead|remove|move|moved|reschedule|shift|postpone|push|bring forward|update|edit|fix|correct|rename|set|make|names?|will be|is on|is at|starts?)\b/i;
  return Boolean(occ && n && parseDates(s).length && !editing.test(s) && !current.includes(n.a.toLowerCase()));
}

/** "14 feb? no wait 15 feb", "4 baje... nahi nahi, 5 baje": the corrected detail wins. */
function selfCorrect(s0: string): string {
  const M = "(?:oh\\s+)?(?:no,?\\s*wait|wait,?\\s*no|no,?\\s*sorry|sorry|i mean|oops|correction|nahi,?\\s*nahi|no,?\\s*actually|actually|nahi|no)";
  const E = "curtains?|gate|jharoka|ribbon|scroll|seal|petals|lanterns?|starfield|starry|envelope|doors?";
  const s = s0
    // "Bilal & Hira, I mean Hira & Bilal": the pair said second wins.
    .replace(new RegExp(`\\b([A-Z][a-z]+)\\s*(?:&|and|aur|n)\\s*([A-Z][a-z]+)\\s*[,.…—–-]*\\s*${M}[,:.!]?\\s+([A-Z][a-z]+)\\s*(&|and|aur|n)\\s*([A-Z][a-z]+)\\b`, "g"), "$3 $4 $5")
    // "Mahnoor and Rehan — sorry, Rayyan", "Karachi.. oh wait no, Hyderabad": a capitalised word is corrected.
    .replace(new RegExp(`\\b([A-Z][a-z]{2,})\\s*[,.…—–-]+\\s*${M}[,:.!]?\\s+(?!I\\b)([A-Z][a-z]{2,})\\b`, "g"), "$2")
    // "seal opening.. no, actually ribbon": one opening for another.
    .replace(new RegExp(`\\b(?:${E})\\b([^.,…]{0,12})[.,…]+\\s*${M}[,:.!]?\\s+(?:${M}[,:.!]?\\s+)?(${E})\\b`, "gi"), "$2$1");
  return s.replace(/\b\d[\w:./-]*(?:\s+(?:[a-z]{3,9}\.?|am|pm))?(?:\s+\d{4})?\s*[?,.!…]*\s*(?:no,?\s*wait|wait,?\s*no|sorry|i mean|oops|correction|actually|nahi,?\s*nahi|no,?\s*no|nahi)[,:.!]?\s+(?=(?:[a-z]+\s+)?\S*\d)/gi, " ");
}

/**
 * "put mehndi at the end, after walima? no actually just change its date": the
 * first idea is taken back. "it" in what's left still means the event named first.
 */
function retract(s0: string): string {
  // "remove the countdown, wait no, keep it, remove the farewell instead": only the second idea stands.
  const comma = /^(.{3,80}?),\s*(?:wait,?\s+no|no,?\s+wait)[,!.]?\s+(?:keep (?:it|them|that),?\s*)?/i;
  const s = comma.test(s0) ? s0.replace(comma, "$1. no wait ").replace(/,?\s*\b\w+\s+(?:stays|rehne do|rahega)\b\s*$/i, "").replace(/\s+instead\s*$/i, "") : s0;
  const m = /^(.{3,80}?)[?.!…]+\s*(?:no,?\s+(?:actually|wait|sorry)|actually,?\s+no|wait,?\s+no|scratch that|forget that|nahi nahi|nahi,?\s+balke)[,!.]?\s+(?:just\s+|sirf\s+)?([\s\S]+)$/i.exec(s);
  if (!m || m[1].split(/\s+/).length > 12) return s;
  const kind = [...m[1].matchAll(/\p{L}+/gu)].map((w) => w[0]).find((w) => parseKind(w));
  return kind ? m[2].replace(/\b(its|it's|it)\b/i, (w) => (/s$/i.test(w) ? `the ${kind}'s` : `the ${kind}`)) : m[2];
}

function describe(s: string, original: string, today: Date): AssistantReply {
  const u = recipeFromSentence(s, today);
  // A street address with a single event: it goes on that event.
  const street = parseAddress(original);
  if (street && u.recipe.events.length === 1 && !u.recipe.events[0].address) u.recipe = { ...u.recipe, events: [{ ...u.recipe.events[0], address: street }] };
  // Keep family names typed with the first names ("Sidra & Hamza Raza").
  for (const slot of ["primary", "secondary"] as const) {
    const p = u.recipe.people[slot];
    const at = p ? s.search(new RegExp(`\\b${p.en}\\b`, "i")) : -1;
    const whole = at >= 0 ? fullNameAt(s.slice(at)) : null;
    if (slot === "secondary" && u.recipe.occasion === "anniversary") continue;
    if (p && !/\s/.test(p.en) && whole && whole.split(" ").length > 1 && whole.split(" ").slice(1).every((w) => SURNAME.test(w))) {
      const people = { ...u.recipe.people, [slot]: { ...p, en: [p.en, ...whole.split(" ").slice(1).map(titleCase)].join(" ") } };
      u.recipe = { ...u.recipe, people };
      u.understood = u.understood.map((x) => x.replace(new RegExp(`\\b${p.en}\\b`), people[slot]!.en));
    }
  }
  // "i want a card": nothing to build from yet, so ask rather than guess.
  if (!u.understood.length && s.split(/\s+/).length <= 8) {
    return {
      reply: "Happy to make one with you! What's the occasion, and whose names go on it? For example: “Nikah of Amal & Hadi, 16 October, Pearl Garden Hall, Lahore.” Add the date, city and any colours you love, and I'll set it all up.",
      actions: [],
      suggestions: ["A nikah in Lahore", "A fun mehndi", "A birthday party"],
    };
  }
  let r = u.recipe;
  let urdu = "";
  // Names typed in Urdu script: use them on both sides until the English spelling is given.
  const ur = urduScript.test(original) ? urduNames(original) : [];
  if (ur.length) {
    const named = ur.map((w) => ({ en: lookupName(w)?.en ?? w, ur: w }));
    const solo = r.occasion === "birthday" || r.occasion === "aqiqah" || r.occasion === "corporate";
    r = { ...r, people: { primary: named[0], secondary: solo ? undefined : named[1] ?? r.people.secondary, initials: initialsOf(named[0].en, solo ? undefined : named[1]?.en) }, locale: { default: "ur", bilingual: true } };
    const shown = (solo ? named.slice(0, 1) : named.slice(0, 2)).map((x) => x.en).join(" & ");
    const at = u.understood.findIndex((x) => /&|^\p{Lu}/u.test(x) && !/^(an?|the) /.test(x) && x !== r.city);
    if (at >= 0 && !occasions.some((o) => x(o.label, u.understood[at]))) u.understood[at] = shown;
    else u.understood.splice(1, 0, shown);
    const i = u.missing.indexOf("names");
    if (i >= 0) u.missing.splice(i, 1);
    if (named.some((x) => x.en === x.ur)) urdu = " How are the names spelled in English? Type them and I'll add the English side.";
  } else if (!/[؀-ۿ]/.test(original)) {
    urdu = " If you'd like the names in Urdu too, just type them in Urdu.";
  }
  r = perEvent(r, s, today);
  // Openings, animations and floating things named in the first message ("confetti and balloons").
  const t = new Turn(r, s, original, today);
  t.motion();
  if (t.actions.length) r = t.cur;
  const top = u.ranked.slice(0, 3);
  const got = u.understood.length ? `Got it: ${u.understood.join(", ")}.` : "Here's a first draft to start from.";
  const ask = u.missing.length ? ` Tell me ${u.missing.join(" and ")} when you can.` : "";
  const past = r.events.find((e) => e.date < isoToday(today));
  const warn = past ? ` One thing: ${fmtFull(past.date)} has already passed. Did you mean next year?` : "";
  return {
    reply: `${got} I started you in ${top[0].title} (${top[0].blurb.toLowerCase()}); ${top[1].title} and ${top[2].title} would suit it too.${warn}${ask}${urdu}`,
    actions: [],
    replace: r,
    directions: top.map((d) => d.slug),
    suggestions: ["Make it more elegant", "Use a dark palette", "Formal wording", "Open with a wax seal"],
  };
}

/**
 * "mehndi 4 feb, baraat 6 feb at Royal Palm, walima 7 feb at 1pm": the text from
 * one event's name to the next belongs to that event.
 */
function perEvent(r: Recipe, s: string, today: Date): Recipe {
  const marks = [...s.matchAll(/\p{L}+/gu)].map((m) => ({ at: m.index!, kind: parseKind(m[0]) })).filter((m) => m.kind);
  if (new Set(marks.map((m) => m.kind)).size < 2) return r;
  let lastVenue: string | null = null;
  const claimed = new Set<string>();
  const withVenue = new Set<number>();
  const placeholder = r.events.find((e) => /^venue name$/i.test(e.venue))?.venue ?? "Venue name";
  marks.forEach((m, k) => {
    const seg = s.slice(m.at, marks[k + 1]?.at ?? s.length);
    const i = r.events.findIndex((e) => e.kind === m.kind);
    if (i < 0) return;
    const patch: Record<string, string> = {};
    const date = parseDates(seg, today)[0];
    if (date) patch.date = date;
    const time = /\d/.test(seg) ? parseTime(seg) : null;
    if (time) patch.time = time;
    const venue = parseVenue(seg);
    if (venue) patch.venue = lastVenue = venue;
    else if (/\bsame (marquee|venue|hall|place|hotel|lawn|location)\b/i.test(seg) && lastVenue) patch.venue = lastVenue;
    if (patch.venue) {
      claimed.add(patch.venue);
      withVenue.add(i);
    }
    if (!Object.keys(patch).length) return;
    const res = applyAll(r, [{ type: "setEvent", index: i, patch }]);
    if (!res.errors.length) r = res.recipe;
  });
  // "both in Rawalpindi, Flashman's Hotel": one venue said for all of them.
  if (claimed.size === 1 && /\b(both|all three|all|sab|dono)\b/i.test(s)) {
    const v = [...claimed][0];
    r.events.forEach((e, i) => {
      if (e.venue === v) return;
      const res = applyAll(r, [{ type: "setEvent", index: i, patch: { venue: v } }]);
      if (!res.errors.length) r = res.recipe;
    });
    return r;
  }
  // A venue that belongs to another event's line doesn't stay on an event that named none.
  r.events.forEach((e, i) => {
    if (!withVenue.has(i) && claimed.has(e.venue)) {
      const res = applyAll(r, [{ type: "setEvent", index: i, patch: { venue: placeholder } }]);
      if (!res.errors.length) r = res.recipe;
    }
  });
  return r;
}

const x = (label: string, s: string) => s.toLowerCase().includes(label.toLowerCase());

function miss(s: string, r: Recipe): AssistantReply {
  const nearest = /\b(nice|better|good|pretty|beautiful|gorgeous|wow|attractive|appealing|fancy|classy)\b/i.test(s);
  return {
    reply: nearest
      ? "Happy to make it lovelier. Do you want it more elegant, more festive, or a whole new look? Or pick one of these styles."
      : pick(
          [
            "I'm not sure what to change there. You can say things like “make it emerald and gold”, “move the mehndi to 14 November”, “open with curtains” or “formal wording”. If it's something special, describe it and I'll pass it to the studio. And if you make the change yourself in a tab, I'll remember what you meant next time.",
            "I didn't quite understand that one. Could you say what to change? For example: the names, a date or venue, the colours, the font, the opening or the music. Or make the change in a tab and I'll learn what you meant.",
          ],
          s,
        ),
    actions: [],
    suggestions: nearest ? ["More elegant", "More festive", "Generate a new theme"] : ["Make it more elegant", "Use a dark palette", "Show me other styles"],
    directions: nearest ? rankDirections(r.occasion, [], [], undefined).filter((d) => d.slug !== r.base).slice(0, 3).map((d) => d.slug) : undefined,
    missed: !nearest,
  };
}

/** Common family names, so "Hadi Raza" stays one name. */
const SURNAME = /^(khan|malik|sheikh|shaikh|qureshi|raza|hassan|hasan|hussain|husain|ahmed|ahmad|ali|butt|chaudhry|chaudhary|choudhry|siddiqui|abbasi|awan|mirza|baig|rana|syed|shah|jamil|iqbal|akhtar|anwar|aslam|javed|rehman|rahman|farooq|haider|zaidi|rizvi|naqvi|bukhari|gillani|gilani|hashmi|ansari|memon|bhatti|cheema|gondal|janjua|niazi|khattak|afridi|yousaf|yusuf|saeed|nawaz|sharif|tariq|nadeem|kamal|rashid|kazmi|jafri|durrani|lodhi|kiyani|kayani|tiwana|warraich|sandhu|dar|lone|mughal|paracha|sethi|soomro|talpur|baloch|chohan|chauhan|zafar|aziz|latif|karim|kareem|majeed|hameed|khalid|asif|imran|sultan|nasir|naseer|mahmood|mehmood|masood|jilani|usmani|farooqi|khawaja|khwaja|pirzada|qazi|kazi)$/i;
const NAME_STOP = /^(the|our|my|in|to|and|is|are|names?|urdu|english|card|please|change|it|this|that|date|time|venue|colou?rs?|font|music|style|first|spelling|name|hai|ka|ki|ko|ke|wrong|galat|incorrect|correct|right|fine|ok|okay|same|both|them|us|keep|everything|else|also|not|nahi|nahin|instead|should|be|with|on|at|for|from|of|weds|aur|plus|make|set|put|add|remove|bride|groom|double|single|letter|spelled|spelt|please|thanks|thank|plz|thx|likhna|likho|kar|kr|do|se|hai|change|changed|actually|really|full|use|his|her|baraat|mehndi|walima|nikah|dholki|engagement|lahore|karachi|islamabad|hall|hotel)$/i;
const nameLike = (w: string) => !NAME_STOP.test(w) && !parseCity(w) && (!!lookupName(w) || SURNAME.test(w) || /^\p{Lu}\p{Ll}/u.test(w));
/** The name starting a piece of text, with up to two family names after it ("Hadi Raza", "ayaan ahmed"). */
function fullNameAt(text: string): string | null {
  const words = text.trim().split(/\s+/);
  if (!words[0] || !/^\p{L}[\p{L}'.-]*$/u.test(words[0]) || NAME_STOP.test(words[0])) return null;
  const out = [words[0].replace(/[.,!?]+$/, "")];
  for (const w of words.slice(1, 3)) {
    const clean = w.replace(/[.,!?]+$/, "");
    if (!/^\p{L}[\p{L}'-]*$/u.test(clean) || !(SURNAME.test(clean) || (/^\p{Lu}/u.test(clean) && nameLike(clean)) || (lookupName(clean) && SURNAME.test(clean)))) break;
    out.push(clean);
    if (clean !== w) break;
  }
  return out.join(" ");
}
/** The name ending a piece of text ("names should be Ayaan Malik" → "Ayaan Malik"). */
function fullNameBefore(text: string): string | null {
  const words = text.trim().split(/\s+/);
  const last = words[words.length - 1];
  if (!last || !/^\p{L}[\p{L}'-]*$/u.test(last) || !nameLike(last)) return null;
  const prev = words[words.length - 2];
  if (prev && /^\p{L}[\p{L}'-]*$/u.test(prev) && nameLike(prev) && (SURNAME.test(last) || lookupName(prev)) && !SURNAME.test(prev)) return `${prev} ${last}`;
  return last;
}

/** Split a message into its separate requests ("mehndi 18 nov, baraat 8pm, remove walima"). */
export function splitClauses(text: string): string[] {
  const verbs = "(?:also\\s+)?(?:the\\s+|its\\s+|my\\s+)?(?:add|remove|delete|make|change|set|switch|move|put|use|turn|show|hide|no|open|then|it|its|it's|walima|mehndi|baraat|nikah|dholki|engagement|rsvp|music|font|colou?rs?|headline|date|time|venue|lanterns?|petals|confetti|stars|birds|fireworks|countdown|blessing|groom|bride|names?|formal|urdu)";
  // Lines first ("- venue: Avari, Mall Road" stays whole), then sentences (case matters here, and "Dr." or "Mr." doesn't end one), then the joins inside each.
  return text
    .split(/\n+/)
    .map((line) => line.replace(/^\s*[-•*]\s+/, ""))
    .flatMap((line) => (/^\s*(venue|address|location|jagah)\b/i.test(line) ? [line] : line.split(/(?<!\b(?:Dr|Mr|Mrs|Ms|Prof|Engr|Capt|Col|Brig|St|No|Sr|Jr))\.\s+(?=\p{Lu})/u).flatMap((part) => part.split(new RegExp(`\\s*(?:;|,(?!\\s*\\d{4})|\\s+(?:and|also|plus|aur|then|&)\\s+(?=${verbs}\\b))\\s*`, "iu")))))
    .map((c) => c.trim())
    .filter(Boolean)
    // "the bride's name is wrong, it's Amaal": the fix belongs with what's wrong.
    .reduce<string[]>((out, c) => {
      const prev = out[out.length - 1];
      if (prev !== undefined && /\b(wrong|galat|incorrect|misspelled|mistake)\s*[.!]?$/i.test(prev)) out[out.length - 1] = `${prev}, ${c}`;
      else out.push(c);
      return out;
    }, [])
    // "mehndi aur baraat ek hi din": a lone event word belongs with what follows.
    .reduce<string[]>((out, c, i, all) => {
      const prev = out[out.length - 1];
      if (prev !== undefined && /^\S+$/.test(prev) && parseKind(prev) && i < all.length) out[out.length - 1] = `${prev} and ${c}`;
      else out.push(c);
      return out;
    }, []);
}

/** One message's worth of edits, clause by clause. Each understood part is removed from `rest` so it isn't read twice. */
class Turn {
  actions: EditorAction[] = [];
  say: string[] = [];
  tips: string[] = [];
  suggestions = new Set<string>();
  directions?: string[];
  special?: AssistantReply;
  /** The clause being read: normalized (`rest`) and as typed (`o`). */
  rest: string;
  o: string;
  /** What's left of the message after whole-message patterns (exact words, address, dress code). */
  leftover: string;
  /** The event the last clause was about, so "add a walima on 18 Oct, 1 pm, same hall" all lands on the walima. */
  focus: number | null = null;
  /** The page the last clause was about ("add the countdown, and put it first"). */
  page: LayoutBlock | null = null;
  cur: Recipe;

  constructor(
    readonly start: Recipe,
    readonly s: string,
    readonly original: string,
    readonly today: Date,
  ) {
    this.rest = s;
    this.o = original;
    this.leftover = original;
    this.cur = start;
  }

  push(a: EditorAction, said?: string) {
    const res = applyAll(this.cur, [a]);
    if (res.errors.length) {
      this.say.push(res.errors[0]);
      return false;
    }
    this.cur = res.recipe;
    this.actions.push(a);
    if (said) this.say.push(said);
    return true;
  }
  consume(part: string | undefined) {
    if (part) this.rest = this.rest.replace(part, " ");
  }
  has(re: RegExp) {
    return re.test(this.rest);
  }

  run() {
    this.media();
    if (this.special) return;
    this.studioOnly();
    this.exactWords();
    this.details();
    for (const clause of splitClauses(this.leftover)) {
      this.o = clause;
      this.rest = normalize(clause);
      if (!this.rest.replace(/[^\p{L}\d]/gu, "")) continue;
      this.names();
      this.events();
      this.occasion();
      this.wording();
      this.language();
      this.style();
      this.colour();
      this.fonts();
      this.motion();
      this.sections();
      this.layout();
      this.films();
    }
  }

  // ── Photos and videos of their own ──
  media() {
    const own = /\b(photo|picture|pic|image|selfie|upload)s?\b|\b(our|my|own)\b(?:\s+[\w-]+){0,2}\s+(video|film|clip|footage|shoot|reel)s?\b/i;
    if (own.test(this.s) && !/\b(library|gallery|collection|sitara|sehra|gulnar|noor e safar|rang mahal)\b/i.test(this.s) && !/\bguests?\b/i.test(this.s)) {
      this.special = {
        reply:
          "Yes, you can! Tap the paperclip below this chat, or open the Media tab, and choose your photo or video. A video plays at the opening (or any page you pick); a photo goes on an event page. It stays on this device until you press Send.",
        actions: [],
        suggestions: ["Use a different film", "Show me other styles"],
      };
    }
  }

  // ── Wishes for the studio ──
  studioOnly() {
    for (const [re, why] of STUDIO_ONLY) {
      if (!re.test(this.rest)) continue;
      const clause = this.original.split(/[,;.!?]|\band\b|\balso\b/i).map((x) => x.trim()).find((x) => re.test(normalize(x))) ?? this.original;
      this.push({ type: "addWish", text: clause.replace(/^(can|could|would) you (please )?/i, "").replace(/^(we|i) (also )?(want|need|would like)\s+/i, "").replace(/^./, (c) => c.toUpperCase()).slice(0, 300) }, `${why} I've added it to your wish list, and they'll follow up when you send the card.`);
      this.leftover = this.leftover.replace(clause, " ");
      return;
    }
  }

  // ── Exact words: any quoted line, headline, message, host line ──
  exactWords() {
    const s = this.leftover;
    // "change 'Pull the ribbon' to 'Open our invitation'": any line on the card, by its current words.
    const swap = /["“'‘]([^"”'’]{2,120})["”'’][^"“'‘]{0,30}?\b(?:to|with|into|as)\b\s*["“'‘]([^"”'’]{1,200})["”'’]/i.exec(s);
    if (swap) {
      const [, from, to] = swap;
      const entry = textEntries(composeCard(this.cur).config).find((t) => t.value.en.trim().toLowerCase() === from.trim().toLowerCase() || t.value.ur === from.trim());
      if (entry) this.push({ type: "setTextAt", path: entry.path, value: { ...entry.value, en: to.trim() } }, `Changed “${from}” to “${to.trim()}”.`);
      else this.say.push(`I couldn't find “${from}” on the card. Check the exact words in the Words tab (Every word).`);
      this.leftover = s.replace(swap[0], " ");
      return;
    }

    const line = /\b(headline|heading|main title|title|tagline|greeting|invitation line|main message|message|body text|farewell(?: title)?|closing line|whatsapp message|share message)\b\s*(?:should|to|will|can)?\s*(?:be|say|says|read|reads|to|as|=|likho|likh do|likhein|likhna|likhen|mein likho|par likho)?\s*(?:to\s+)?[:=]?\s*(.{2,300})$/i.exec(s);
    if (line) {
      let value = line[2].trim();
      let after = "";
      const quoted = /^["“'‘]([^"”'’]{1,200})["”'’]/.exec(value);
      if (quoted) {
        after = value.slice(quoted[0].length);
        value = quoted[1];
      } else {
        const cut = /[,;]\s+(?=(?:and\s+)?(?:make|change|use|add|remove|gold|dark|light|font|colou?r|theme|no |open|music|formal|in urdu))/i.exec(value);
        if (cut) {
          after = value.slice(cut.index);
          value = value.slice(0, cut.index);
        }
      }
      value = value.trim().replace(/[.!]+$/, "");
      const toneOnly = parseTone(value) && value.split(/\s+/).length <= 3;
      if (value.length >= 2 && !/^(more|less|a bit|bit|be|in urdu|in english|is wrong|wrong|page|section|screen|off|on)\b/i.test(value) && !toneOnly && !/\b(colou?r|font|bigger|smaller|bold)\b/i.test(value)) {
        const which = line[1].toLowerCase();
        const field =
          /headline|heading|title|tagline/.test(which) && !/farewell/.test(which)
            ? "headline"
            : /greeting|invitation line/.test(which)
              ? "wording.greeting"
              : /farewell|closing/.test(which)
                ? "farewell.title"
                : /whatsapp|share/.test(which)
                  ? "share.message"
                  : "wording.body";
        this.push({ type: "setText", field, value: { en: value } }, `The ${which} now reads “${value}”.`);
        this.suggestions.add("Add the Urdu version");
        this.leftover = s.slice(0, line.index) + " " + after;
        return;
      }
    }

    const host = /((?:from |with love,? |by )?the famil(?:y|ies) of .{2,120}?)(?:\s+(?:should|to|will|can) (?:be|go|appear|come).*)?$/i.exec(s);
    if (host) {
      const v = host[1].trim().replace(/^./, (c) => c.toUpperCase());
      this.push({ type: "setText", field: "host.line", value: { en: v } }, `The line at the top now reads “${v}”.`);
      this.leftover = s.slice(0, host.index);
    }
  }

  /** Address and dress code run to the end of the message, commas included. */
  details() {
    const s = this.leftover.replace(/\s*\n+\s*/g, ", ").replace(/:,\s*/g, ": ");
    const n = normalize(s);
    const target = (k: string | null) => {
      const kind = k ? parseKind(normalize(k)) : parseKind(n.split(/dress ?code|address/i)[0]) ?? parseKind(n);
      const i = kind ? this.cur.events.findIndex((e) => e.kind === kind) : 0;
      return i >= 0 ? i : 0;
    };
    const dress = /\bdress ?code(?: for (?:the )?(\p{L}+))?(?: is| will be|:| should be| =)?\s+(.{2,100}?)\s*$/iu.exec(s);
    if (dress) {
      const i = target(dress[1] ?? null);
      const value = dress[2].trim().replace(/[.!]+$/, "").replace(/^./, (c) => c.toUpperCase());
      this.push({ type: "setEvent", index: i, patch: { dressCode: { en: value } } }, `Dress code for the ${this.cur.events[i].name.en}: ${value}.`);
      this.leftover = s.slice(0, dress.index);
      return;
    }
    const addr = /\baddress(?: for (?:the )?(\p{L}+))?(?: is|:| =)?\s+(?=[\p{L}\d])(.{4,160}?)\s*$/iu.exec(s);
    if (addr) {
      const i = target(addr[1] ?? null);
      this.push({ type: "setEvent", index: i, patch: { address: addr[2].trim().replace(/[.!]+$/, "") } }, `Address added for the ${this.cur.events[i].name.en}.`);
      this.leftover = s.slice(0, addr.index);
      return;
    }
    // "mehndi ghar pe hai: House 23, Street 9, F-7/3", "venue change: Shalimar Marquee, 52 Canal Bank Road".
    const street = parseAddress(this.original);
    if (street && !this.actions.some((a) => a.type === "setEvent" && "address" in a.patch)) {
      const i = target(null);
      if (this.cur.events[i] && this.cur.events[i].address !== street) this.push({ type: "setEvent", index: i, patch: { address: street } }, `Address added for the ${this.cur.events[i].name.en}.`);
    }
  }

  // ── Names ──
  names() {
    const o = this.o;
    const n = this.rest;
    const r = this.cur;
    const people = () => [r.people.primary, r.people.secondary].filter(Boolean) as { en: string; ur?: string }[];
    const slotOf = (word: string): "primary" | "secondary" | null => {
      const w = word.toLowerCase();
      const known = lookupName(word);
      const match = (p?: { en: string; ur?: string }) => !!p && (p.en.toLowerCase() === w || p.ur === word || (known !== null && p.en === known.en));
      const hit = match(this.cur.people.primary) ? "primary" : match(this.cur.people.secondary) ? "secondary" : null;
      // "ayaans name" (no apostrophe).
      return hit ?? (/[^s]s$/i.test(word) ? slotOf(word.slice(0, -1)) : null);
    };
    const asName = (word: string): { en: string; ur?: string } => {
      if (/\s/.test(word.trim()) && !/[؀-ۿ]/.test(word)) {
        const [first, ...restWords] = word.trim().split(/\s+/);
        const f = asName(first);
        return { en: [f.en, ...restWords.map((w) => titleCase(w))].join(" "), ...(f.ur && !restWords.length ? { ur: f.ur } : {}) };
      }
      const k = lookupName(word);
      if (/[؀-ۿ]/.test(word)) return k ? { en: k.en, ur: word } : { en: word, ur: word };
      return k ? { en: k.en === word.toLowerCase() ? k.en : titleCase(word), ur: k.ur } : { en: titleCase(word) };
    };
    // "Hadi Raza likh do... nahi sirf Hadi hi theek hai", "Zara Ali → actually just Zara is fine".
    const just = /\b(?:sirf|just|only)\s+(\p{L}[\p{L}'-]*)\s+(?:hi\s+)?(?:theek|thik|is fine|is ok|is okay|is enough|fine|rakho|rakhein|will do)\b/iu.exec(this.s)?.[1];
    const set = (patch: { primary?: { en: string; ur?: string }; secondary?: { en: string; ur?: string } }, said: string) => {
      if (just)
        for (const k of ["primary", "secondary"] as const) {
          const p = patch[k];
          if (p && p.en.toLowerCase().startsWith(`${just.toLowerCase()} `)) {
            const short = p.en.split(" ")[0];
            patch[k] = { ...p, en: short };
            said = said.replace(p.en, short);
          }
        }
      this.push({ type: "setPeople", ...patch }, said);
      this.rest = "";
      if (!patch.primary?.ur && !patch.secondary?.ur) this.suggestions.add("Type the names in Urdu");
    };
    const NOT = /^(the|our|my|in|to|and|is|are|names?|urdu|english|card|please|change|it|this|that|date|time|venue|colou?rs?|font|music|style|first|spelling|name|hai|ka|ki|ko|wrong|galat|incorrect|correct|right|fine|ok|okay|same|both|them|us|please|thanks|thank|likhna|likho|kar|kr|se|with|stays?|remains?|unchanged|as|will|can|apostrophe|spelt|spelled)$/i;
    void people;

    const bySex = (w: "bride" | "groom") => {
      const g = (p?: { en: string }) => (p ? genderOf(p.en.split(" ")[0]) : null);
      const brideSlot = g(r.people.primary) === "f" || g(r.people.secondary) === "m" ? "primary" : g(r.people.secondary) === "f" || g(r.people.primary) === "m" ? "secondary" : "primary";
      return w === "bride" ? brideSlot : brideSlot === "primary" ? "secondary" : "primary";
    };
    const slotFor = (w: string) => (/^(bride|dulhan)$/i.test(w) ? bySex("bride") : /^(groom|dulha)$/i.test(w) ? bySex("groom") : slotOf(w));

    // "put the groom's name first", "Hadi first".
    const first = /\b(?:put|show|keep|write|have)\s+(?:the\s+)?(\p{L}+?)(?:'s)?(?:\s+name)?\s+(?:first|on top|before)\b/iu.exec(n) ?? /^\s*(?:the\s+)?(\p{L}+?)(?:'s)?(?:\s+name)?\s+(?:first|on top)\b/iu.exec(n);
    if (first && r.people.secondary) {
      const slot = slotFor(first[1]);
      if (slot === "secondary") {
        set({ primary: r.people.secondary, secondary: r.people.primary }, `Swapped: ${r.people.secondary.en} now comes first.`);
        return;
      }
      if (slot === "primary") {
        this.say.push(`${r.people.primary.en} already comes first.`);
        this.rest = "";
        return;
      }
    }

    // Titles: "add Dr. before Hadi", "Hadi should be Dr. Hadi".
    const title = /\badd\s+(Dr\.?|Doctor|Prof\.?|Engr\.?|Eng\.?|Mr\.?|Mrs\.?|Miss|Ms\.?|Hafiz|Syed|Syeda|Mufti|Maulana|Barrister|Capt\.?|Captain|Major|Col\.?|Brig\.?|Justice|Advocate)\s+(?:before|in front of|to|with)\s+(?:the\s+)?(\p{L}+)(?:'s)?(?:\s+name)?/iu.exec(n);
    if (title) {
      const slot = slotFor(title[2]);
      const p = slot ? r.people[slot] : undefined;
      if (slot && p) {
        const t = title[1].replace(/^doctor$/i, "Dr.").replace(/^(dr|prof|engr|eng|mr|mrs|ms|capt|col|brig)$/i, "$1.");
        const label = t[0].toUpperCase() + t.slice(1);
        set({ [slot]: { ...p, en: `${label} ${p.en.replace(/^(Dr|Prof|Engr|Mr|Mrs|Ms)\.?\s+/i, "")}` } }, `Added the title: ${label} ${p.en}.`);
        return;
      }
    }

    // Family names: "Zara ka surname: Zara Qureshi", "add Raza to Hadi's name", "Hadi's surname is Raza".
    if (/\b(surname|last name|family name|full name|poora naam|pura naam)\b/i.test(n)) {
      for (const m of n.matchAll(/(\p{L}[\p{L}'-]*)\s+(\p{L}[\p{L}'-]*)/gu)) {
        const slot = slotOf(m[1]);
        if (slot && !slotOf(m[2]) && (SURNAME.test(m[2]) || (/^\p{Lu}/u.test(m[2]) && nameLike(m[2])))) {
          const v = asName(fullNameAt(n.slice(m.index)) ?? `${m[1]} ${m[2]}`);
          set({ [slot]: v }, `Name set to ${v.en}.`);
          return;
        }
      }
      const sur = /(\p{L}+)(?:'s|\s+(?:ka|ki|ke))?\s+(?:surname|last name|family name)\s+(?:is\s+|hai\s+|:\s*|=\s*|should be\s+)?(\p{L}[\p{L}'-]*)/iu.exec(n);
      const slot = sur ? slotFor(sur[1]) : null;
      if (sur && slot && r.people[slot] && !NAME_STOP.test(sur[2])) {
        const v = { ...r.people[slot]!, en: `${r.people[slot]!.en.split(" ")[0]} ${titleCase(sur[2])}` };
        set({ [slot]: v }, `Name set to ${v.en}.`);
        return;
      }
    }

    // "Amal nahi Amaal hai" (Urdu order: not Amal, Amaal).
    const nahi = /(\p{L}[\p{L}'-]*)\s+(?:nahi|nahin|nai)\s*,?\s+(\p{L}[\p{L}'-]*)/iu.exec(n);
    if (nahi && slotOf(nahi[1]) && nameLike(nahi[2]) && nahi[2].toLowerCase() !== nahi[1].toLowerCase()) {
      const v = asName(fullNameAt(n.slice(nahi.index + nahi[0].length - nahi[2].length)) ?? nahi[2]);
      set({ [slotOf(nahi[1])!]: v }, `Fixed it: ${v.en}.`);
      return;
    }
    // "Amal ki spelling Aamal hai", "Hadi's spelling is Haadi".
    const spelt = /(\p{L}[\p{L}'-]*)(?:'s|\s+(?:ki|ka|ke))?\s+spelling\s+(?:is\s+|hai\s+|should be\s+|:\s*)?(\p{L}[\p{L}'-]*)/iu.exec(n);
    if (spelt && slotOf(spelt[1]) && nameLike(spelt[2]) && !/^(wrong|galat|incorrect)$/i.test(spelt[2]) && spelt[2].toLowerCase() !== spelt[1].toLowerCase()) {
      const v = asName(spelt[2]);
      set({ [slotOf(spelt[1])!]: v }, `Fixed the spelling: ${v.en}.`);
      return;
    }
    // "zara spelling is wrong, it's Zaara".
    const wrong = /(\p{L}[\p{L}'-]*?)(?:'s)?\s+(?:names?\s+)?(?:spelling|name|names|ka names|ki spelling)\s+(?:is\s+)?(?:wrong|galat|incorrect|misspelled)\W*(?:(?:it'?s|its|it is|should be|correct is|sahi)\s+)?(\p{L}[\p{L}'-]*)/iu.exec(n);
    if (wrong && slotFor(wrong[1]) && nameLike(wrong[2]) && !NOT.test(wrong[2]) && wrong[2].toLowerCase() !== wrong[1].toLowerCase()) {
      const v = asName(wrong[2]);
      set({ [slotFor(wrong[1])!]: v }, `Fixed the spelling: ${v.en}.`);
      return;
    }
    // "Ayaan's actual name on the card should be Muhammad Ayaan".
    const actual = /(\p{L}[\p{L}'-]*?)(?:'s)?\s+(?:(?:actual|real|full|proper|correct|complete)\s+)?name\s+(?:on the (?:card|invite|invitation)\s+)?(?:should be|is|will be|must be)\s+/iu.exec(n);
    if (actual && slotOf(actual[1])) {
      const whole = fullNameAt(n.slice(actual.index + actual[0].length));
      if (whole && !NOT.test(whole.split(" ")[0]) && whole.toLowerCase() !== actual[1].toLowerCase()) {
        const v = asName(whole);
        set({ [slotOf(actual[1])!]: v }, `Name set to ${v.en}.`);
        return;
      }
    }
    // "it's not Zara, it's Zara's sister Anum who's getting married".
    const notWho = /\b(?:it'?s|its|it is)\s+not\s+(\p{L}+)\b/iu.exec(this.s);
    if (notWho && slotOf(notWho[1])) {
      const who = /\b(?:it'?s|its|it is)\s+(?:\p{L}+'s\s+(?:sister|brother|cousin|friend|daughter|son|bhai|behen)\s+)?(\p{Lu}[\p{L}'-]+)/u.exec(o);
      if (who && who[1].toLowerCase() !== notWho[1].toLowerCase() && !slotOf(who[1]) && nameLike(who[1]) && !NOT.test(who[1])) {
        const v = asName(who[1]);
        set({ [slotOf(notWho[1])!]: v }, `Fixed it: ${v.en} instead of ${notWho[1][0].toUpperCase() + notWho[1].slice(1)}.`);
        return;
      }
    }

    // One name changed: "change Hadi to Taimur", "Amal -> Areeba", "Hadi ki jagah Haadi". (Both names at once is handled below.)
    const pairArrow = /(\p{L}+)\s*(?:weds|and|&|aur|\/)\s*(\p{L}+)\s*->\s*(\p{L}+)\s*(?:weds|and|&|aur|\/)\s*(\p{L}+)/iu.exec(n);
    const both = !!pairArrow && !!slotOf(pairArrow[1]) && !!slotOf(pairArrow[2]);
    const renames: { primary?: { en: string; ur?: string }; secondary?: { en: string; ur?: string } } = {};
    const told: string[] = [];
    if (!both)
      for (const m of n.matchAll(/(\p{L}[\p{L}'-]*)(?:'s)?(?:\s+(?:spelling|name|ka names|ki spelling|names))?\s+(?:->|to|should be|ko|se|as|into|is spelled|spelled|spelt|spelling)\s+(\p{L}[\p{L}'-]*)/giu)) {
        const slot = slotOf(m[1]);
        const whole = fullNameAt(n.slice(m.index! + m[0].length - m[2].length)) ?? m[2];
        if (slot && !renames[slot] && !NOT.test(m[2]) && !NAME_STOP.test(m[2]) && whole.toLowerCase() !== m[1].toLowerCase()) {
          renames[slot] = asName(whole);
          told.push(`${m[1][0].toUpperCase() + m[1].slice(1)} to ${renames[slot]!.en}`);
        }
      }
    if (told.length) {
      set(renames, `Changed ${told.join(" and ")}.`);
      return;
    }

    // Swap the order.
    if (/\b(swap|switch|reverse|flip)\b.{0,12}\b(names|order)\b|\b(\p{L}+) (should )?(come|go|be) first\b/iu.test(n)) {
      const lead = /\b(\p{L}+) (?:should )?(?:come|go|be) first\b/iu.exec(n)?.[1];
      const wantSwap = !lead || slotOf(lead) === "secondary";
      if (r.people.secondary && wantSwap) {
        set({ primary: r.people.secondary, secondary: r.people.primary }, `Swapped: ${r.people.secondary.en} now comes first.`);
        return;
      }
    }

    // "Ayaan weds Zara -> Danish weds Komal".
    const pairs = /(\p{L}+)\s*(?:weds|and|&|aur|\/)\s*(\p{L}+)\s*->\s*(\p{L}+)\s*(?:weds|and|&|aur|\/)\s*(\p{L}+)/iu.exec(n);
    if (pairs && slotOf(pairs[1]) && slotOf(pairs[2])) {
      const a = asName(pairs[3]);
      const b = asName(pairs[4]);
      set({ [slotOf(pairs[1])!]: a, [slotOf(pairs[2])!]: b }, `Names changed to ${slotOf(pairs[1]) === "primary" ? `${a.en} & ${b.en}` : `${b.en} & ${a.en}`}.`);
      return;
    }

    // Bride / groom, by who is who on the card (names know their gender).
    const role = (w: "bride" | "groom") => {
      const colon = new RegExp(`\\b${w}\\b[^:\\n]{0,40}:\\s*(\\p{L}[\\p{L}'-]+)`, "iu").exec(n);
      if (colon && !NOT.test(colon[1])) return fullNameAt(n.slice(colon.index + colon[0].length - colon[1].length)) ?? colon[1];
      const m = new RegExp(`\\b${w}(?:'?s)?(?: ka| ki)?(?: names?)?(?:\\s*(?:is|hai|will be|:|=|should be|to|ko|change|changed|update|updated|now|actually|really|in fact))*\\s+(\\p{L}[\\p{L}'-]+)`, "iu").exec(n);
      return m ? fullNameAt(n.slice(m.index + m[0].length - m[1].length)) ?? m[1] : undefined;
    };
    const bride = role("bride");
    const groom = role("groom");
    const okWord = (w?: string) => !!w && !NOT.test(w.split(" ")[0]);
    if (okWord(bride) || okWord(groom)) {
      const brideSlot = bySex("bride");
      const groomSlot = bySex("groom");
      const patch: { primary?: { en: string; ur?: string }; secondary?: { en: string; ur?: string } } = {};
      if (okWord(bride)) patch[brideSlot] = asName(bride!);
      if (okWord(groom)) patch[groomSlot] = asName(groom!);
      set(patch, `Names set: ${[patch.primary?.en ?? r.people.primary.en, patch.secondary?.en ?? r.people.secondary?.en].filter(Boolean).join(" & ")}.`);
      return;
    }

    // Urdu script: spellings for the names on the card, or new names.
    if (urduScript.test(o) && !/->/.test(n)) {
      const ur = urduNames(o);
      const onlyNames = o.replace(/[^؀-ۿ\s]/g, " ").trim().split(/\s+/).every((w) => ur.join(" ").includes(w) || ["اور", "و", "نام"].includes(w));
      if (ur.length && (onlyNames || /\bnames?\b/i.test(n))) {
        const mapped = ur.map(asName);
        const same = mapped.every((m, i) => people()[i] && people()[i].en === m.en) || mapped.every((m) => /[؀-ۿ]/.test(m.en));
        if (same && !/\bnames?\b/i.test(n.replace(/[؀-ۿ]/g, ""))) {
          set({ primary: { ...r.people.primary, ur: ur[0] }, ...(r.people.secondary && ur[1] ? { secondary: { ...r.people.secondary, ur: ur[1] } } : {}) }, `Added the Urdu spelling${ur[1] ? "s" : ""}: ${ur.join(" اور ")}.`);
        } else {
          set({ primary: mapped[0], ...(mapped[1] && r.occasion !== "corporate" ? { secondary: mapped[1] } : {}) }, `Names set to ${mapped.map((m) => (m.ur && m.ur !== m.en ? `${m.en} (${m.ur})` : m.en)).join(" & ")}.`);
        }
        this.suggestions.add("Urdu first");
        return;
      }
    }

    const fix = /\b(?:it'?s|its) (\p{L}+),? not (\p{L}+)\b/iu.exec(n);
    if (fix && slotOf(fix[2])) {
      const v = asName(fix[1]);
      set({ [slotOf(fix[2])!]: v }, `Fixed the spelling: ${v.en}.`);
      return;
    }

    // Just two names: "Komal & Usman", "Komal & Usman, Lahore".
    const bare = /^\s*(?:[^:]{0,30}:\s*)?(?:(?:it'?s|its|it is|they are|names are|should be|actually)\s+)?(\p{L}[\p{L}'-]+(?:\s+\p{L}[\p{L}'-]+)?)\s*(?:&|and|aur|\/|weds|\+)\s*(\p{L}[\p{L}'-]+(?:\s+\p{L}[\p{L}'-]+)?)\s*[.!]?\s*$/iu.exec(n);
    if (bare && (fullNameBefore(bare[1]) !== bare[1] || fullNameAt(bare[2]) !== bare[2])) bare.splice(0, 3, bare[0], "", "");
    if (bare && bare[1] && (lookupName(bare[1].split(" ")[0]) || /^\p{Lu}/u.test(bare[1])) && (lookupName(bare[2].split(" ")[0]) || /^\p{Lu}/u.test(bare[2])) && !parseColours(n).length && !NOT.test(bare[1].split(" ")[0]) && !NOT.test(bare[2].split(" ")[0])) {
      const a = asName(bare[1]);
      const b = asName(bare[2]);
      set({ primary: a, secondary: b }, `Names set to ${a.en} & ${b.en}.`);
      return;
    }

    // "names are hiba and saad", "change the names to …", "the couple is …", "put our names in: …", "it's for …".
    const trigger = /\b(names?|couple|it'?s for|this is for|rename|call (us|them))\b/i;
    if (!trigger.test(n)) return;
    const after = n.split(trigger).slice(-1)[0] ?? "";
    const link = /\s*(?:&|\band\b|\bweds\b|\+|,|\/|\baur\b)\s*/iu.exec(after);
    const left = link ? fullNameBefore(after.slice(0, link.index)) : null;
    const right = link ? fullNameAt(after.slice(link.index + link[0].length)) : null;
    const pair = left && right && !NOT.test(left.split(" ")[0]) && !NOT.test(right.split(" ")[0]) ? [`${left}${link![0]}${right}`, left, right] : null;
    const single = /(?:is|are|to|:|in)?\s*(\p{L}[\p{L}'-]+)\s*$/iu.exec(after.trim());
    if (pair) {
      const a = asName(pair[1]);
      const b = asName(pair[2]);
      this.push({ type: "setPeople", primary: a, secondary: r.occasion === "corporate" ? null : b }, `Names set to ${a.en} & ${b.en}.`);
      this.consume(pair[0]);
      if (!a.ur) this.suggestions.add("Type the names in Urdu");
    } else if (single && !NOT.test(single[1]) && !NAME_STOP.test(single[1]) && single[1].length > 1) {
      const a = asName(single[1]);
      this.push({ type: "setPeople", primary: a }, `Name set to ${a.en}.`);
      this.consume(single[0]);
    } else if (/\b(change|edit|fix|update|rename|correct)\b/i.test(n) && !this.actions.length) {
      const who = [r.people.primary.en, r.people.secondary?.en].filter(Boolean).join(" & ");
      this.special = { reply: `Sure. What should the names be? Right now it says ${who}. You can type both (“Amal & Hadi”) or just one (“groom Hadi Raza”).`, actions: [], suggestions: [] };
      this.rest = "";
    }
  }

  // ── Events: add, remove, move, date, time, venue, RSVP, city ──
  events() {
    const s = this.rest;
    const r = () => this.cur;
    // "nikah bhi add karo, baraat wale din 5 baje": the baraat's day, for the event being talked about.
    const sameDay = /\bon the (\w+) day\b/i.exec(s);
    const dayOf = sameDay ? parseKind(sameDay[1]) : null;
    // "nikah bhi add karo baraat wale din": the event is the nikah; the day is the baraat's.
    const other = dayOf ? parseKinds(s).find((k) => k !== dayOf) ?? null : null;
    const kind = dayOf && this.focus !== null && !other ? null : dayOf ? other : parseKind(s);
    let dates = parseDates(s, this.today);
    if (dayOf && (this.focus !== null || other) && !dates.length) {
      const d = this.cur.events.find((e) => e.kind === dayOf)?.date;
      if (d) dates = [d];
    }
    // "16/10 is wrong, it should be 17/10": the corrected date is the last one.
    if (dates.length > 1 && /\b(should be|instead|not|wrong|correct(ed)? date|actually)\b/i.test(s)) dates = [dates[dates.length - 1]];
    if (/\b(is wrong|wrong|incorrect|galat)\b/i.test(s) && !/\b(should|instead|actually|it'?s|its|is the)\b/i.test(s)) dates = [];
    const time = parseTime(s);
    const indexOf = (): number => {
      if (kind) {
        const i = r().events.findIndex((e) => e.kind === kind);
        if (i >= 0) return i;
      }
      if (/\b(last|final)\b/i.test(s)) return r().events.length - 1;
      const ord = /\b(first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|6th)\s+(event|day|function|page)\b/i.exec(s)?.[1].toLowerCase();
      const map: Record<string, number> = { first: 0, "1st": 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, fifth: 4, "5th": 4, sixth: 5, "6th": 5 };
      if (ord) return map[ord];
      return this.focus ?? 0;
    };

    // RSVP deadline, guest count, on/off.
    if (/\b(rsvp|reply by|respond by|confirm by)\b/i.test(s)) {
      const guests = /\b(\d{1,2})\s+(guests?|people|persons?)\b/i.exec(s)?.[1];
      if (dates[0] || guests) {
        this.push({ type: "setRsvp", ...(dates[0] ? { deadline: dates[0] } : {}), ...(guests ? { maxGuests: Number(guests) } : {}) }, `${dates[0] ? `Guests can reply until ${fmtDay(dates[0])}.` : ""}${guests ? ` Each reply can bring up to ${guests}.` : ""}`.trim());
        if (dates[0] && dates[0] >= r().events[0].date) this.tips.push("Heads up: that reply-by date is on or after the first event. About 10 days before usually works best.");
        this.rest = "";
        return;
      }
    }

    // "cancel walima and baraat, only mehndi stays": everything but that one goes.
    const only = /\b(?:only|sirf|just)\s+(?:the\s+)?(\p{L}+)\s+(?:stays|remains|should stay|will stay|rahe|rahega|rahegi|left)\b|\bkeep only (?:the\s+)?(\p{L}+)\b/iu.exec(s);
    const keep = only ? parseKind(only[1] ?? only[2]) : null;
    if (keep && r().events.some((e) => e.kind === keep)) {
      const gone = r().events.filter((e) => e.kind !== keep).map((e) => e.name.en);
      for (let j = r().events.length - 1; j >= 0; j--) if (r().events[j].kind !== keep) this.push({ type: "removeEvent", index: j });
      if (gone.length) this.say.push(`Removed the ${gone.join(" and the ")}. Only the ${r().events[0].name.en} stays.`);
      this.focus = null;
      this.rest = "";
      return;
    }

    // Remove.
    if (kind && /\b(remove|delete|drop|cancel|cancelled|no longer|don'?t need|do not need|skip|without the|get rid of|not having)\b|\bno (mehndi|baraat|walima|dholki|nikah|engagement)\b/i.test(s)) {
      const i = r().events.findIndex((e) => e.kind === kind);
      if (i >= 0) this.push({ type: "removeEvent", index: i }, `Removed the ${r().events[i].name.en}.`);
      else this.say.push(`There's no ${kindLabel(r(), kind)} on the card, so nothing to remove.`);
      this.focus = null;
      this.rest = "";
      return;
    }

    // Shift by days or weeks: "postpone by one week", "bring the mehndi forward 2 days".
    const shift =
      /\b(postpone|delay|push|move|shift|prepone|bring|pull)\b.*?\b(?:by|forward|back|ahead|earlier|later)?\s*(a|an|one|two|three|four|\d{1,2})\s+(days?|weeks?)\b/i.exec(s) ??
      /()\b(a|an|one|two|three|four|\d{1,2})\s+(days?|weeks?)\b.{0,20}\b(postpone|later|earlier|bring forward|ahead|back|forward)\b/i.exec(s);
    if (shift && !dates.length) {
      const num: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4 };
      const n = (num[shift[2].toLowerCase()] ?? Number(shift[2])) * (/week/i.test(shift[3]) ? 7 : 1);
      const sign = /\b(prepone|forward|earlier|bring)\b/i.test(s) && !/\b(later|back)\b/i.test(s) ? -1 : 1;
      const targets = kind ? [indexOf()] : r().events.map((_, i) => i);
      const add = (d: string, k: number) => {
        const x = new Date(`${d}T12:00`);
        x.setDate(x.getDate() + k);
        return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
      };
      const plan = targets.map((i) => ({ i, date: add(r().events[i].date, sign * n) }));
      for (const p of plan) this.push({ type: "setEvent", index: p.i, patch: { date: p.date } });
      this.say.push(`${targets.length > 1 ? "Moved every event" : `Moved the ${r().events[targets[0]].name.en}`} ${sign > 0 ? "later" : "earlier"} by ${n % 7 === 0 ? `${n / 7} week${n > 7 ? "s" : ""}` : `${n} day${n > 1 ? "s" : ""}`}${targets.length === 1 ? `, to ${fmtDay(plan[0].date)}` : ""}.`);
      this.order();
      this.rest = "";
      return;
    }

    // "swap the mehndi and baraat dates".
    const kinds = parseKinds(s).filter((k) => r().events.some((e) => e.kind === k));
    if (kinds.length === 2 && /\b(swap|exchange|interchange|switch)\b/i.test(s) && /\b(dates?|days?|tareekh)\b/i.test(s)) {
      const [a, b] = kinds.map((k) => r().events.findIndex((e) => e.kind === k));
      const [da, db] = [r().events[a].date, r().events[b].date];
      this.push({ type: "setEvent", index: a, patch: { date: db } });
      this.push({ type: "setEvent", index: b, patch: { date: da } });
      this.say.push(`Swapped them: the ${r().events[a].name.en} is now on ${fmtDay(db)} and the ${r().events[b].name.en} on ${fmtDay(da)}.`);
      this.order();
      this.rest = "";
      return;
    }
    // "mehndi aur baraat ek hi din, 20 nov".
    if (kinds.length >= 2 && dates.length === 1 && /\b(same day|same date|both on|together on)\b/i.test(s)) {
      for (const k of kinds) this.push({ type: "setEvent", index: r().events.findIndex((e) => e.kind === k), patch: { date: dates[0] } });
      this.say.push(`The ${kinds.map((k) => kindLabel(r(), k)).join(" and ")} are now both on ${fmtDay(dates[0])}.`);
      this.rest = "";
      return;
    }

    // Already there: "add a mehndi on 19 nov" when it's on 19 Nov.
    if (kind && /\b(add|another|new)\b/i.test(s) && r().events.some((e) => e.kind === kind && (!dates[0] || e.date === dates[0]))) {
      const e = r().events.find((x) => x.kind === kind)!;
      if (!dates[0] || e.date === dates[0]) {
        this.say.push(`There's already a ${e.name.en} on ${fmtDay(e.date)}. If you meant a second one on another day, tell me the date.`);
        this.rest = "";
        return;
      }
    }

    // Add (explicitly, or an event the card doesn't have yet but now has a date).
    const wantsAdd = /\b(add|plus|also have|another|include|there'?s also|there will also be|new event)\b/i.test(s);
    if (kind && (wantsAdd || (dates[0] && !r().events.some((e) => e.kind === kind))) && !SECTION_WORDS.some(([re]) => re.test(s) && !/\b(event|function)\b/i.test(s))) {
      if (this.push({ type: "addEvent", kind, date: dates[0] }, `Added a ${kindLabel(r(), kind)}${dates[0] ? ` on ${fmtDay(dates[0])}` : ""}.`)) {
        const i = r().events.findIndex((e) => e.kind === kind && (!dates[0] || e.date === dates[0]));
        this.focus = i >= 0 ? i : null;
        const patch: Record<string, string> = {};
        if (time) patch.time = time;
        const venue = this.venue(s);
        if (venue) patch.venue = venue;
        if (Object.keys(patch).length && i >= 0) this.push({ type: "setEvent", index: i, patch });
        if (!dates[0]) this.suggestions.add(`Set the ${kind} date`);
      }
      this.order();
      this.rest = this.rest.replace(new RegExp(`\\b${kind}\\b`, "i"), " ");
      return;
    }

    // Change date / time / venue of one event.
    const i = indexOf();
    const e = r().events[i];
    if (!e) return;
    if (kind) this.focus = i;
    // "mehndi 18 ko kar do", "the date is wrong, it's the 17th": a day on its own keeps the event's month.
    const lone = !kind && (r().events.length === 1 || this.focus !== null) && /\b(date|day|tareekh)\b/i.test(s);
    if ((kind || lone) && !dates.length && !time) {
      const day = (lone ? /(?<![:.\d])\b(?:the\s+)?(\d{1,2})(st|nd|rd|th)\b/i : /(?<![:.\d])\b(\d{1,2})(?:st|nd|rd|th)?\b(?!\s*(?:am|pm|:|\.\d|baje|guests?|people|days?|weeks?))/i).exec(kind ? s.replace(new RegExp(kind, "i"), "") : s);
      if (day && Number(day[1]) >= 1 && Number(day[1]) <= 31) {
        const d = `${e.date.slice(0, 8)}${String(Number(day[1])).padStart(2, "0")}`;
        if (!Number.isNaN(new Date(`${d}T12:00`).getTime()) && new Date(`${d}T12:00`).getDate() === Number(day[1])) dates = [d];
      }
    }
    const patch: Record<string, string> = {};
    if (dates[0] && !/\b(date|tareekh) (is wrong|wrong)\b(?!.*\b(it'?s|its|should be|is the|actually)\b)/i.test(s)) patch.date = dates[0];
    // A date that has passed: ask instead of putting it on the card.
    if (patch.date && patch.date < isoToday(this.today)) {
      const next = `${Number(patch.date.slice(0, 4)) + 1}${patch.date.slice(4)}`;
      this.special = { reply: `${fmtFull(patch.date)} has already passed, so I've left the date as it is. Did you mean ${fmtFull(next)}?`, actions: [], suggestions: [`Yes, ${fmtFull(next)}`] };
      delete patch.date;
    }
    if (patch.date && patch.date === e.date) {
      this.say.push(`The ${e.name.en} is already on ${fmtDay(e.date)}.`);
      delete patch.date;
    }
    // Several events and none named: ask which one, rather than guess.
    if (patch.date && !kind && this.focus === null && r().events.length > 1 && !/\b(last|final|first|second|third|1st|2nd|3rd)\b/i.test(s)) {
      const list = r().events.map((x) => x.name.en);
      this.special = { reply: `Which one should move to ${fmtDay(patch.date)}: the ${list.slice(0, -1).join(", the ")} or the ${list[list.length - 1]}?`, actions: [], suggestions: list.map((x) => `${x} on ${fmtDay(patch.date!)}`) };
      delete patch.date;
    }
    if (time) patch.time = time;
    const venue = this.venue(s);
    if (venue) patch.venue = venue;
    if (/\b(same|that) (hall|venue|place|marquee|location|spot)\b/i.test(s)) {
      const other = r().events.find((x, j) => j !== i && x.venue && x.venue !== "Venue name");
      if (other) patch.venue = other.venue;
    }
    // "all events at Serena Hotel": one venue for every event.
    if (patch.venue && !kind && (/\b(all|every|each|both)\b.{0,15}\b(events?|functions?|days?)\b|\beverything\b|^\s*(both|all|all three)\b/i.test(s)) && r().events.length > 1) {
      const named = parseKinds(this.s);
      const targets = r().events.map((e, j) => ({ e, j })).filter(({ e }) => named.length < 2 || named.includes(e.kind));
      targets.forEach(({ j }) => this.push({ type: "setEvent", index: j, patch: { venue: patch.venue! } }));
      this.say.push(`${targets.length === r().events.length ? "Every event" : targets.map(({ e }) => e.name.en).join(" and ")} ${targets.length > 1 ? "are" : "is"} now at ${patch.venue}.`.replace("Every event are", "Every event is"));
      delete patch.venue;
      this.consume(venue ?? undefined);
    }
    if (Object.keys(patch).length) {
      const prayer = /\bafter (asr|maghrib|isha|jumu'?ah|jummah|juma|zuhr)\b/i.exec(s)?.[1];
      const timeSaid = patch.time && prayer ? `at ${patch.time} (after ${prayer[0].toUpperCase() + prayer.slice(1).toLowerCase()}; prayer times shift through the year, so check closer to the day)` : patch.time && `at ${patch.time}`;
      const what = [patch.date && `on ${fmtDay(patch.date)}`, timeSaid, patch.venue && `at ${patch.venue}`].filter(Boolean).join(", ");
      if (patch.date !== undefined || patch.time !== undefined || patch.venue !== undefined) this.push({ type: "setEvent", index: i, patch }, `The ${e.name.en} is now ${what}.`);
      this.order();
      if (venue) this.consume(venue);
    }
    // "sab kuch Islamabad se Rawalpindi shift", "from Lahore to Karachi": the new city is the one it moves to.
    const move = /\b(?:from\s+)?(\p{L}+(?:\s\p{L}+)?)\s+(?:se|to|->)\s+(\p{L}+(?:\s\p{L}+)?)/iu.exec(s);
    const city = (move && parseCity(move[1]) && parseCity(move[2]) ? parseCity(move[2]) : null) ?? parseCity(s);
    if (city && city !== r().city) this.push({ type: "setCity", city }, `Moved everything to ${city}.`);
  }

  /** Venue from the clause, written as the visitor wrote it. */
  venue(s: string): string | null {
    const o = this.o;
    const named = parseVenue(o);
    if (named) return named;
    const lower = /\bvenue (?:is|will be|:|=)?\s*(?:the\s+)?([\p{L}'&. -]{3,80}?)\s*(?:[,.;]|$|\b(?:in|on|at) )/iu.exec(o)?.[1];
    if (lower && !parseCity(lower) && !/^(same|that|the same)\b/i.test(lower)) return titleCase(lower.trim());
    if (/\b(at|in) (our|my|the) (home|house|place|residence|ghar)\b/i.test(s) || /\bat home\b|\bghar (par|pe)\b/i.test(s)) return "Our home";
    return null;
  }

  /** Warn when the events are no longer in a sensible order (e.g. walima before baraat). */
  order() {
    const ev = this.cur.events;
    const pos = (k: string) => ev.find((e) => e.kind === k)?.date;
    const b = pos("baraat");
    const w = pos("waleema");
    const m = pos("mehndi");
    if (b && w && w < b) this.tips.push("Heads up: the walima is before the baraat. Usually it's the day after; want me to move it?");
    else if (b && m && m > b) this.tips.push("Heads up: the mehndi is after the baraat. It's usually a day or two before.");
  }

  // ── Occasion switch ──
  occasion() {
    if (/\b(film|video|clip|footage|open with|opens with|entrance|entry)\b/i.test(this.rest)) return;
    if (/\bopening\b/i.test(this.rest) && !/\b(grand opening|shop opening|store opening|office opening|opening ceremony|inauguration|launch)\b/i.test(this.rest)) return;
    const occ = /\b(make it|switch to|change to|change it to|it'?s (an?|actually)|instead|convert to)\b/i.test(this.rest) ? parseOccasion(this.rest) : null;
    if (occ && occ !== this.cur.occasion && !this.actions.some((a) => a.type === "addEvent" || a.type === "removeEvent" || a.type === "setEvent")) {
      this.push({ type: "setOccasion", occasion: occ }, `Switched to a ${occasions.find((o) => o.id === occ)!.label.toLowerCase()}; I kept your names, city and venue.`);
    }
  }

  // ── Tone of the wording ──
  wording() {
    const s = this.rest;
    // "formal nahi", "not so formal": the word they don't want doesn't count.
    const wanted = s.replace(/\b(formal|fun|playful|warm|casual)\s+(nahi|nahin|not)\b|\b(not|no|nahi|don'?t want)\s+(so\s+|too\s+)?(formal|fun|playful|warm|casual)\b/gi, " ");
    const asked = /\b(wording|words|tone|text|message|language|write|written|sound)\b/i.test(s) || /\b(more|less|bit|very|thoda|thora) (formal|fun|playful|warm|casual|respectful)\b/i.test(s) || /\b(fun|playful|formal|casual)\b.{0,25}\bmake\b|\bmake\b.{0,15}\b(fun|playful|formal|casual)\b/i.test(s);
    const tone = asked ? parseTone(wanted.replace(/less formal/i, "warm")) : null;
    if (tone) {
      this.push({ type: "setTone", tone }, pick([`Rewrote the wording to sound ${tone}.`, `The words now feel ${tone}.`], s));
      this.consume(s.match(/\b(more |less |bit |very )?(formal|fun|playful|warm|casual|respectful|heartfelt|funny)\b/i)?.[0]);
    }
  }

  // ── Language ──
  language() {
    const s = this.rest;
    if (this.actions.some((a) => a.type === "setLocale")) return;
    if (/\b(english only|only english|no urdu|without urdu|remove urdu)\b/i.test(this.s)) {
      this.push({ type: "setLocale", default: "en", bilingual: false }, "English only now.");
      return;
    }
    if (/\b(can'?t|cannot|don'?t|doesn'?t) (read|speak|understand) urdu\b/i.test(s)) return;
    if (/\b(english only|no urdu|without urdu|remove urdu)\b/i.test(s)) this.push({ type: "setLocale", default: "en", bilingual: false }, "English only now.");
    else if (/\b(add urdu|bilingual|both languages|urdu (and|&) english|english (and|&) urdu|urdu (option|switch|too|also))\b/i.test(s)) this.push({ type: "setLocale", bilingual: true }, "Guests can now switch between English and Urdu.");
    else if (/\burdu\b/i.test(s) && !/\b(names?|type|spell)\b/i.test(s)) this.push({ type: "setLocale", default: "ur", bilingual: true }, "The card now opens in Urdu, with an English switch for guests who need it.");
    else if (/\benglish (first|by default|default)\b|\bdefault (language )?english\b|\bin english\b/i.test(s)) this.push({ type: "setLocale", default: "en", bilingual: true }, "English opens first now.");
  }

  // ── Whole style ──
  style() {
    const s = this.rest;
    const film = /\b(film|video|clip|footage)\b/i.test(s);
    const named = directions.find((d) => new RegExp(`\\b${d.title}\\b`, "i").test(s));
    if (named && !film && named.slug !== this.cur.base) {
      this.push({ type: "setDirection", base: named.slug }, `Switched to ${named.title}: ${named.blurb.toLowerCase()}. Your names and words stayed.`);
      this.consume(named.title);
    }
    if (/\b(other|different|more|alternative|another) (styles?|designs?|options|looks?|ideas|themes?)\b|\bshow me\b|\bsuggest(ions)?\b/i.test(s)) {
      const ranked = rankDirections(this.cur.occasion, parseMoods(s), parseColours(s), darkWanted(s)).filter((d) => d.slug !== this.cur.base);
      this.directions = ranked.slice(0, 3).map((d) => d.slug);
      this.say.push(`Here are three that suit a ${occasions.find((o) => o.id === this.cur.occasion)!.label.toLowerCase()}: ${ranked.slice(0, 3).map((d) => d.title).join(", ")}. Tap one to try it.`);
    }
    if (/\b(new|random|fresh|surprise)\b.*\b(theme|look|palette|colou?rs?)\b|\bsurprise me\b|\bgenerate\b/i.test(s)) {
      const current = this.cur.palette.kind === "custom" ? this.cur.palette.color : "";
      const options = THEMES.filter((t) => t.color !== current);
      const t = options[Math.floor(Math.random() * options.length)];
      this.push({ type: "setPalette", palette: { kind: "custom", color: t.color, mode: t.mode } });
      const pair = bestFont(t.mood, this.cur.fonts?.display);
      if (pair) this.push({ type: "setFonts", pair: pair.id });
      this.say.push(`Here's a fresh ${t.mode} theme with ${pair?.display ?? "new"} type, a ${t.mood} feel. Ask again for another.`);
      this.suggestions.add("Generate another theme");
      this.rest = this.rest.replace(/\b(theme|look|palette|colou?rs?)\b/gi, " ");
    }
    if (/\b(prettier|nicer|more beautiful|better looking|look better|more attractive|fancier|classier|wow)\b/i.test(s) && !this.actions.length) {
      const pair = bestFont("elegant", this.cur.fonts?.display);
      if (pair) this.push({ type: "setFonts", pair: pair.id }, `I gave it more refined type (${pair.display}).`);
      if (!this.cur.motif || this.cur.motif === "none") this.push({ type: "setMotif", motif: this.cur.occasion === "birthday" || this.cur.occasion === "corporate" ? "confetti" : "petals" }, "Added a gentle floating motif.");
      const ranked = rankDirections(this.cur.occasion, ["elegant"], [], undefined).filter((d) => d.slug !== this.cur.base);
      this.directions = ranked.slice(0, 3).map((d) => d.slug);
      this.say.push("Or try one of these styles for a bigger change.");
    }
  }

  // ── Colour and light/dark ──
  colour() {
    const s = this.rest;
    const all = parseColours(s);
    const metal = (c: string) => c === "#B08A3E" || c === "#AEB7C2";
    // "emerald and gold": the first non-metal colour leads; gold/silver alone can lead too.
    const colours = all.filter((c) => !metal(c)).concat(all.filter(metal));
    // "light not dark", "dark nahi": the word they don't want doesn't count.
    const said = s.replace(/\b(not|no|nahi|instead of)\s+(dark|light|darker|lighter)\b|\b(dark|light)\s+(nahi|nahin|not)\b(?!\s+(dark|light|darker|lighter)\b)/gi, " ");
    const lighter = /\b(lighter|brighter|light|airy|pastel|softer|too dark|less dark|white background)\b/i.test(said);
    const darker = /\b(darker|dark|night|moody|deeper|richer|too light|too bright|black background|on black)\b/i.test(said);
    const wantDark = /\btoo dark|less dark\b/i.test(said) ? false : /\btoo (light|bright)\b/i.test(said) ? true : lighter && !darker ? false : darker && !lighter ? true : undefined;
    // "light kar do, bohat dark hai": the second clause says the same thing again.
    const done = this.actions.find((a) => a.type === "setPalette");
    if (done && !colours.length && done.type === "setPalette" && done.palette.kind === "custom" && done.palette.mode === (wantDark ? "dark" : "light")) return;
    const talk = /\b(colou?rs?|palette|theme|make it|more|use|in|dark|darker|light|lighter|shade|tone|background|go|try)\b/i.test(s) || colours.length > 0;
    if (talk && (colours.length || wantDark !== undefined) && !this.has(/\b(ring|arch)s?\b/i)) {
      const current = this.cur.palette.kind === "custom" ? this.cur.palette : null;
      const baseDark = directions.find((d) => d.slug === this.cur.base)?.tone === "dark";
      const color = colours[0] ?? current?.color ?? (wantDark ? "#16264C" : "#B08A3E");
      const l = hexToOklch(color)?.l ?? 0.5;
      // Deep colours make a dark card and pale ones a light card; in-between keeps the current feel.
      const mode = wantDark !== undefined ? (wantDark ? "dark" : "light") : l < 0.45 ? "dark" : l > 0.78 ? "light" : current?.mode ?? (baseDark && l < 0.6 ? "dark" : "light");
      // "maroon and gold", "gold on black": the second colour becomes the accent.
      const accent = colours.length > 1 && colours[1] !== color ? colours[1] : undefined;
      if (this.push({ type: "setPalette", palette: { kind: "custom", color, mode, ...(accent ? { accent } : {}) } })) {
        const name = colours.length ? (all.length > 1 ? "those colours" : "that colour") : "your colour";
        this.say.push(pick([`New ${mode} palette built around ${name}; every line still passes the readability check.`, `Recoloured it in a ${mode} palette around ${name}, and checked every line is easy to read.`], s));
        if (/#(E4B416|2E7D4F)/.test(colours.join()) && this.cur.occasion === "mehndi") this.tips.push("Yellow and green is the classic mehndi pairing, good choice.");
        else if (mode === "dark" && !current) this.tips.push("Dark palettes look especially rich on phones at night.");
      }
    } else if (/\b(original|default|designer'?s?|old|previous|initial) (colou?rs?|palette|look)\b|\b(reset|undo) (the )?colou?rs?\b/i.test(s)) {
      this.push({ type: "setPalette", palette: { kind: "base" } }, "Back to the designer's own palette.");
    }
  }

  // ── Fonts ──
  fonts() {
    const s = this.rest;
    if (this.actions.some((a) => a.type === "setFonts")) return;
    const named = fontPairs.find((p) => new RegExp(`\\b(${p.display}|${p.body})\\b`, "i").test(s));
    if (named && /\b(font|type|use|try|in|with|typeface)\b/i.test(s)) {
      this.push({ type: "setFonts", pair: named.id }, `Now in ${named.display} with ${named.body}.`);
      return;
    }
    const script = /\b(script|handwritten|hand.?written|cursive|calligraphy font|signature)\b/i.test(s);
    if (script) {
      const pair = fontPairs.find((p) => /script|vibes/i.test(p.id) && p.display !== this.cur.fonts?.display) ?? fontPairs.find((p) => p.id === "pinyon-manrope")!;
      this.push({ type: "setFonts", pair: pair.id }, `Switched to ${pair.display}, a flowing hand script.`);
      return;
    }
    const bolder = /\b(bolder|heavier|thicker|stronger) (font|type|text|letters)\b|\bbold font\b/i.test(s);
    const moods: Mood[] = bolder ? ["bold"] : /\b(more|less|make it|feel|look|style|vibe|font|type|typography|lettering)\b/i.test(s) && !this.actions.some((a) => a.type === "setTone") ? parseMoods(s) : [];
    if (moods.length) {
      const pair = bestFont(moods[0], this.cur.fonts?.display);
      if (pair) this.push({ type: "setFonts", pair: pair.id }, `Changed the type to ${pair.display} with ${pair.body} for a ${moods[0]} feel.`);
      return;
    }
    if (/\b(font|typeface|lettering|typography)\b/i.test(s)) {
      const i = fontPairs.findIndex((p) => p.display === this.cur.fonts?.display);
      const pair = fontPairs[(i + 1) % fontPairs.length];
      this.push({ type: "setFonts", pair: pair.id }, `Trying ${pair.display} with ${pair.body}. Say “another font” to keep going.`);
    }
  }

  // ── Opening, animation, motif, music ──
  motion() {
    const s = this.rest;
    const openWords = /\b(open|opens|opening|entrance|entry|intro|start|starts|begin|tap|unlock|reveal with)\b/i.test(s) && !/\b(film|video|clip)\b/i.test(s);
    if (openWords) {
      const e = ENTRANCE_WORDS.find(([re]) => re.test(s))?.[1];
      if (e) {
        this.push({ type: "setEntrance", entrance: e }, `It now opens with: ${entrances.find((x) => x.id === e)!.gesture.toLowerCase()}.`);
        if (e === "seal") this.tips.push("Guests love the little moment of breaking the seal.");
      } else if (/\b(no|skip|without|plain|simple) (opening|entrance|animation at the start)\b/i.test(s)) {
        this.push({ type: "setEntrance", entrance: null }, "Back to the design's own opening.");
      }
    }
    const sceneHit = SCENE_WORDS.find(([re]) => re.test(s))?.[1];
    const short = s.trim().split(/\s+/).length <= 3;
    const sceneRe = SCENE_WORDS.find(([, id]) => id === sceneHit)?.[0];
    const notScene = !!sceneRe && new RegExp(`\\b(no|without|remove|not|don'?t want|hata)\\s+(?:the\\s+|any\\s+)?(?:${sceneRe.source})`, "i").test(s);
    if (sceneHit && notScene) {
      if (this.cur.visual === sceneHit) this.push({ type: "setVisual", visual: "backdrop" }, "Took that animation out; it's a calm painted background now.");
    } else if (sceneHit && (short || /\b(scene|animation|animated|show|use|with|add|visual|background|want|at the end|at the start|ending|finale|in the end)\b/i.test(s)) && !openWords) {
      this.push({ type: "setVisual", visual: sceneHit }, `The animation is now ${scenes.find((x) => x.id === sceneHit)!.label.toLowerCase()}.`);
    } else if (/\b(no animation|simple background|plain background|static|calm background|less busy|too busy)\b/i.test(s)) {
      this.push({ type: "setVisual", visual: "backdrop" }, "Switched to a calm painted background.");
    }
    const motif = motifs.find((m) => m.id !== "none" && new RegExp(`\\b${m.label.replace(/s$/, "")}s?\\b`, "i").test(s) && (short || /\b(float|floating|falling|flying|motif|add|with|sprinkle|some|want|background|balloons|everywhere|shower|lots of)\b/i.test(s)));
    if (motif && !/\bno\b/i.test(s)) this.push({ type: "setMotif", motif: motif.id }, `Added floating ${motif.label.toLowerCase()}.`);
    else if (/\bno (motif|floating|petals|confetti|leaves|birds|stars|lanterns|fireflies)\b|\bremove the (petals|confetti|floating)|\b(no|nothing|without|remove( the)?|stop( the)?) (moving|floating|flying|falling) (things|stuff|objects|bits|elements)?|\bnothing (moving|floating)\b/i.test(s)) this.push({ type: "setMotif", motif: "none" }, "Removed the floating motif.");

    // A particular song by name ("add Tum Hi Ho song"): needs the studio (and the rights).
    const title =
      /\b(?:add|play|use|put|want|with)\s+(?:the\s+)?(?:song\s+)?["“']?((?:\p{Lu}[\p{L}']*\s?){1,6}?)["”']?\s*(?:song|track|gaana|in the background)\b/u.exec(this.o) ??
      /\b(?:song|gaana|gana|track)\s*:?\s+["“']?((?:\p{Lu}[\p{L}']*\s?){1,6})["”']?/u.exec(this.o);
    if (title && !musicTracks.some((t) => new RegExp(t.label.split(" ")[0], "i").test(title[1])) && !directions.some((d) => new RegExp(d.title, "i").test(title[1]))) {
      this.push({ type: "addWish", text: `Song: ${title[1].trim()}` }, `A particular song like “${title[1].trim()}” is something the studio arranges (it needs the rights). I've added it to your wish list.`);
      this.rest = "";
      return;
    }
    if (/\b(no|without|turn off|mute|stop|remove|off)\b.{0,12}\b(music|song|sound|audio)\b|\b(music|sound|audio)\b.{0,6}\boff\b|\bno music\b/i.test(s)) {
      this.push({ type: "setMusic", music: "off" }, "Music is off.");
    } else if (/\b(music|song|track|tune|audio|sound)\b/i.test(s)) {
      const byName = musicTracks.find((t) => new RegExp(`\\b(${t.label.split(" ")[0]}|${t.id.replace(/-/g, " ")})\\b`, "i").test(s.replace(/\b(music|song|track)\b/gi, "")));
      const m = parseMoods(s)[0];
      const track = byName ?? (m ? bestTrack(m) : musicTracks[(musicTracks.findIndex((t) => t.id === this.cur.music) + 1) % musicTracks.length]);
      if (track) this.push({ type: "setMusic", music: track.id }, `Music: ${track.label} (${track.mood.toLowerCase()}). Press play on the card to hear it.`);
    }
  }

  // ── Pages on and off ──
  sections() {
    const s = this.rest;
    for (const [re, sec] of SECTION_WORDS) {
      if (!re.test(s)) continue;
      if (/\b(first|last|before|after|top|end|order|move)\b/i.test(s) && !/\b(remove|hide|delete|turn off|switch off|get rid of|don'?t want|no)\b/i.test(s)) continue; // that's layout
      if (/\b(remove|hide|no|without|turn off|switch off|off|skip|drop|don'?t (want|need)|get rid of|band)\b/i.test(s)) this.push({ type: "setSection", section: sec, on: false }, `Hid the ${sec} page.`);
      else if (/\b(add|show|include|turn on|with|bring back|want)\b/i.test(s)) {
        this.push({ type: "setSection", section: sec, on: true }, `The ${sec} page is on.`);
        this.page = LAYOUT_WORDS.find(([w]) => w.test(s))?.[1] ?? this.page;
      }
    }
  }

  // ── Page order ──
  layout() {
    const s = this.rest;
    if (/\b(schedules?|timelines?|programmes?)\b.*\b(together|one page|single page|same page|combined)\b|\ball (the )?schedules\b|\b(all|every)\b.{0,20}\b(events?|functions?)\b.{0,25}\b(together|one page|one schedule|single page)\b|\bone schedule\b/i.test(s)) {
      this.push({ type: "setLayout", schedules: "together" }, "All the schedules now sit together on one page.");
      return;
    }
    if (/\b(schedules?|timelines?)\b.*\b(after each|with each|separate|under each)\b/i.test(s)) {
      this.push({ type: "setLayout", schedules: "after-each" }, "Each event now has its schedule right after it.");
      return;
    }
    if (/\b(remove|hide|delete|no|without|turn off|switch off|don'?t want|get rid of)\b/i.test(s)) return;
    let blocks = LAYOUT_WORDS.map(([re, b]) => ({ b, at: s.search(re) })).filter((x) => x.at >= 0).sort((a, z) => a.at - z.at);
    // "countdown add karo, and put it first": "it" is the page just talked about.
    if (!blocks.length && this.page && /\b(it|this|that|woh|ise|usay)\b/i.test(s)) blocks = [{ b: this.page, at: 0 }];
    if (!blocks.length || !/\b(first|last|before|after|top|end|start|beginning|order|move)\b/i.test(s)) return;
    const order = [...(this.cur.layout?.order ?? defaultLayoutOrder)];
    const subject = blocks[0].b;
    const other = blocks[1]?.b;
    const move = (to: number) => {
      const from = order.indexOf(subject);
      if (from < 0) return;
      order.splice(from, 1);
      order.splice(Math.max(0, Math.min(order.length, to)), 0, subject);
    };
    if (/\b(first|top|start|beginning)\b/i.test(s)) move(0);
    else if (/\b(last|end|bottom)\b/i.test(s)) move(order.length);
    else if (other && /\bbefore\b/i.test(s)) move(order.indexOf(other) - (order.indexOf(subject) < order.indexOf(other) ? 1 : 0));
    else if (other && /\bafter\b/i.test(s)) move(order.indexOf(other) + (order.indexOf(subject) < order.indexOf(other) ? 0 : 1));
    else return;
    this.push({ type: "setLayout", order }, `New page order: ${order.join(", ")}.`);
    // Moving a hidden page means they want to see it.
    const sec = subject as string;
    if (sec in this.cur.sections && this.cur.sections[sec as keyof typeof this.cur.sections] === false) this.push({ type: "setSection", section: sec as "blessing", on: true }, `Turned the ${sec} page on too.`);
  }

  // ── Films from the collection ──
  films() {
    const s = this.rest;
    if (!/\b(film|video|clip|footage|movie)\b/i.test(s)) return;
    const slot: "opening" | "closing" | number = /\b(closing|end|last page|farewell)\b/i.test(s)
      ? "closing"
      : (() => {
          const k = parseKind(s);
          const i = k ? this.cur.events.findIndex((e) => e.kind === k) : -1;
          return i >= 0 ? i : "opening";
        })();
    const where = slot === "opening" ? "the opening" : slot === "closing" ? "the closing" : `the ${this.cur.events[slot].name.en} page`;
    if (/\b(remove|no|without|hide|turn off|delete)\b/i.test(s)) {
      this.push({ type: "setMedia", slot, media: { kind: "none" } }, `No film on ${where} now.`);
      return;
    }
    const d = directions.find((x) => new RegExp(`\\b${x.title}\\b`, "i").test(s));
    const clips = mediaLibrary.filter((c) => !d || c.design === d.slug);
    const want = slot === "opening" ? /opening/i : slot === "closing" ? /closing/i : null;
    const clip = (want && clips.find((c) => want.test(c.label))) ?? clips.find((c) => c.id !== (this.cur.media.opening as { id?: string } | undefined)?.id) ?? clips[0];
    if (clip && (d || /\b(different|another|other|new|change)\b/i.test(s))) {
      this.push({ type: "setMedia", slot, media: { kind: "library", id: clip.id } }, `${where[0].toUpperCase()}${where.slice(1)} now plays ${clip.label}.`);
      this.suggestions.add("Use a different film");
    } else if (/\b(use|show|want|with|back)\b/i.test(s) && directions.find((x) => x.slug === this.cur.base)?.footage) {
      this.push({ type: "setVisual", visual: "film" }, "Using this design's film. The studio shoots a fresh version for your order.");
    }
  }

  reply(): AssistantReply {
    const said = this.say.filter(Boolean);
    const opener = this.actions.some((a) => a.type !== "addWish") && said.length && !/^(Here|I'|There|The card|Switched|Back|No |Names|Added|Removed)/.test(said[0]) ? `${pick(OPENERS, this.s)} ` : "";
    if (this.special && this.actions.length) said.push(this.special.reply);
    const tip = this.tips.length ? ` ${this.tips[0]}` : "";
    for (const x of ["Show me other styles", "Formal wording", "Try a different font", "Change the music"]) if (this.suggestions.size < 3) this.suggestions.add(x);
    return { reply: `${opener}${said.join(" ")}${tip}`.trim(), actions: this.actions, suggestions: [...this.suggestions].slice(0, 4), directions: this.directions };
  }
}

/**
 * A visitor's document (PDF, Word, text), read on the device. A first document
 * sets up the whole card; a later one fills in what it says, event by event.
 */
export function respondToDocument(name: string, text: string, recipe: Recipe, opts: { first?: boolean; today?: Date } = {}): AssistantReply {
  const today = opts.today ?? new Date();
  const clean = normalize(stripContact(text.replace(/\s+/g, " ").trim()));
  if (!clean) return { reply: `I couldn't find any text in “${name}”. If it's a scan or a picture, type the key details here instead.`, actions: [], suggestions: [] };
  if (opts.first) {
    const u = recipeFromSentence(clean.slice(0, 4000), today);
    return {
      reply: `I read “${name}” and set up the card: ${u.understood.join(", ") || "a first draft"}.${u.missing.length ? ` I couldn't find ${u.missing.join(" or ")}; tell me and I'll add it.` : ""}`,
      actions: [],
      replace: u.recipe,
      directions: u.ranked.slice(0, 3).map((d) => d.slug),
      suggestions: ["Show me other styles", "Formal wording", "Use a dark palette"],
    };
  }
  const actions: EditorAction[] = [];
  const found: string[] = [];
  let r = recipe;
  const push = (a: EditorAction) => {
    const res = applyAll(r, [a]);
    if (!res.errors.length) {
      r = res.recipe;
      actions.push(a);
    }
  };
  const names = parseNames(clean, parseOccasion(clean) ?? recipe.occasion);
  if (names) {
    push({ type: "setPeople", primary: { en: names.a }, ...(names.b ? { secondary: { en: names.b } } : {}) });
    found.push(names.b ? `${names.a} & ${names.b}` : names.a);
  }
  // Event by event: each sentence or line that names an event updates that event.
  const parts = text.split(/\n+|(?<=[.;])\s+/).map((p) => normalize(p)).filter(Boolean);
  const touched = new Set<number>();
  for (const p of parts) {
    const kind = parseKind(p);
    let i = kind ? r.events.findIndex((e) => e.kind === kind) : -1;
    const date = parseDates(p, today)[0];
    if (kind && i < 0 && date) {
      push({ type: "addEvent", kind, date });
      i = r.events.findIndex((e) => e.kind === kind);
      found.push(`a ${kind}`);
    }
    if (i < 0) continue;
    const patch: Record<string, string> = {};
    if (date) patch.date = date;
    const time = parseTime(p);
    if (time) patch.time = time;
    const venue = parseVenue(p);
    if (venue) patch.venue = venue;
    if (Object.keys(patch).length) {
      push({ type: "setEvent", index: i, patch });
      touched.add(i);
      found.push(`the ${r.events[i].name.en} ${Object.keys(patch).join(" and ")}`);
    }
  }
  // No event names at all: dates in order.
  if (!touched.size) {
    parseDates(clean, today).slice(0, r.events.length).forEach((date, i) => push({ type: "setEvent", index: i, patch: { date } }));
    const time = parseTime(clean);
    const venue = parseVenue(clean);
    if (time || venue) push({ type: "setEvent", index: 0, patch: { ...(time ? { time } : {}), ...(venue ? { venue } : {}) } });
    if (actions.length) found.push("dates and details");
  }
  const city = parseCity(clean);
  if (city && city !== r.city) {
    push({ type: "setCity", city });
    found.push(city);
  }
  if (!actions.length) return { reply: `I read “${name}” but didn't spot names, dates or venues in it. Tell me what to take from it and I'll fill it in.`, actions, suggestions: [] };
  const occ = parseOccasion(clean);
  return {
    reply: `From “${name}” I filled in ${found.slice(0, 5).join(", ")}. Have a look at the Events tab to check.${occ && occ !== recipe.occasion ? ` It reads like a ${occ}: say “make it a ${occ}” to switch.` : ""}`,
    actions,
    suggestions: ["Formal wording", "Show me other styles"],
  };
}

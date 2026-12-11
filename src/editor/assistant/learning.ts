import { editorAction, type EditorAction } from "../actions";
import { normalize, stripContact } from "./language";

/**
 * How the assistant learns, with no server and no model.
 *
 * On this device: when it doesn't understand a phrase and the visitor then
 * shows what they meant (by rephrasing, or by making the change in a panel),
 * it remembers "that phrase means these changes" and does them next time.
 *
 * For IntellAte: phrases it missed, and what they turned out to mean, travel
 * with the visitor's request (without names, numbers or contact details). The
 * owner reviews them; good ones become permanent rules here and examples for
 * the IntellAte LLM's skill book (`~/LLM`). Nothing is learned from strangers
 * automatically, so nobody can teach it bad habits.
 */

export type Lesson = { phrase: string; actions: EditorAction[]; at: number; uses: number };

const KEY = "intellate-assistant:lessons:v1";
const MISS_KEY = "intellate-assistant:missed:v1";
const MAX = 60;
const WINDOW = 3 * 60_000;

/** Only style choices are learned: never names, dates, words or files (those are personal). */
const LEARNABLE = new Set<EditorAction["type"]>([
  "setPalette", "setFonts", "setVisual", "setEntrance", "setMotif", "setMusic", "setSection", "setLocale", "setTone", "setLayout", "setDirection", "setColourAt", "resetOverrides",
]);
const learnable = (a: EditorAction) => LEARNABLE.has(a.type) && !(a.type === "setMedia");

const STOP = new Set("a an the it its it's this that please pls can could would you u me my our us we i to of for and with make do be is are some bit little just more like kind sort way also too very really".split(" "));
export const tokens = (s: string) =>
  new Set(
    normalize(stripContact(s))
      .toLowerCase()
      .replace(/[^\p{L}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !STOP.has(w)),
  );

export function similarity(a: string, b: string): number {
  const x = tokens(a);
  const y = tokens(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both);
}

/** A phrase safe to keep and to send to the owner: no numbers, emails or phone numbers, short. */
export const cleanPhrase = (s: string) => stripContact(s).replace(/\d+/g, "#").replace(/\s+/g, " ").trim().slice(0, 160);

const store = {
  get<T>(key: string, fallback: T): T {
    if (typeof localStorage === "undefined") return fallback;
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, v: unknown) {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  },
};

export function loadLessons(): Lesson[] {
  const raw = store.get<Lesson[]>(KEY, []);
  return Array.isArray(raw)
    ? raw
        .filter((l) => typeof l?.phrase === "string" && Array.isArray(l.actions))
        .map((l) => ({ ...l, actions: l.actions.filter((a) => editorAction.safeParse(a).success && learnable(a)) }))
        .filter((l) => l.actions.length)
    : [];
}

/** The lesson that best matches what the visitor just typed, if it's close enough. */
export function recall(message: string, lessons: Lesson[]): Lesson | null {
  let best: Lesson | null = null;
  let score = 0;
  for (const l of lessons) {
    const s = similarity(message, l.phrase);
    if (s > score) [best, score] = [l, s];
  }
  return score >= 0.75 ? best : null;
}

function remember(phrase: string, actions: EditorAction[]) {
  const keep = actions.filter(learnable);
  if (!keep.length || !tokens(phrase).size) return;
  const lessons = loadLessons().filter((l) => similarity(l.phrase, phrase) < 0.95);
  lessons.unshift({ phrase: cleanPhrase(phrase), actions: keep.slice(-6), at: Date.now(), uses: 0 });
  store.set(KEY, lessons.slice(0, MAX));
}

export function markUsed(phrase: string) {
  const lessons = loadLessons();
  const l = lessons.find((x) => x.phrase === phrase);
  if (l) {
    l.uses++;
    store.set(KEY, lessons);
  }
}

export function forget(phrase: string) {
  store.set(KEY, loadLessons().filter((l) => l.phrase !== phrase));
}

// ── Watching for "what they meant" after a miss ──
let pending: { phrase: string; at: number; actions: EditorAction[] } | null = null;

/** The assistant didn't understand this. */
export function noteMiss(phrase: string) {
  pending = { phrase, at: Date.now(), actions: [] };
  const missed = store.get<string[]>(MISS_KEY, []);
  const p = cleanPhrase(phrase);
  if (p && !missed.includes(p)) store.set(MISS_KEY, [p, ...missed].slice(0, 30));
}

/**
 * Something changed after a miss. A rephrase in the chat ("chat") is the answer
 * on its own and closes the lesson; changes made by hand in the tabs ("panel")
 * add up until the visitor's next chat message.
 */
export function noteChange(actions: EditorAction[], from: "chat" | "panel" = "panel") {
  if (!pending || Date.now() - pending.at > WINDOW) {
    pending = null;
    return;
  }
  const keep = actions.filter(learnable);
  if (from === "chat") {
    if (keep.length) remember(pending.phrase, keep);
    pending = null;
    return;
  }
  if (!keep.length) return;
  // Typing in a field sends many small changes of the same kind: keep the latest of each.
  const others = pending.actions.filter((a) => !keep.some((k) => k.type === a.type && JSON.stringify(Object.keys(k)) === JSON.stringify(Object.keys(a))));
  pending.actions = [...others, ...keep].slice(-6);
  remember(pending.phrase, pending.actions);
}

/** The visitor wrote again in the chat: whatever they did by hand since a miss is the whole lesson. */
export function closeLesson() {
  if (pending?.actions.length) pending = null;
}

/** What goes to the owner with a request: phrases it missed and what they came to mean. */
export function lessonsForOwner(): { missed: string[]; learned: { phrase: string; actions: EditorAction[] }[] } {
  return {
    missed: store.get<string[]>(MISS_KEY, []).slice(0, 30),
    learned: loadLessons()
      .slice(0, 30)
      .map(({ phrase, actions }) => ({ phrase, actions })),
  };
}

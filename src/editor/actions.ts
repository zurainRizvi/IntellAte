import { z } from "zod";
import { cardConfigs } from "@/cards";
import { defaultLayoutOrder } from "@/engine/schema";
import { entranceKind, eventKind, layoutBlock, motifKind } from "@/engine/schema";
import { directionBySlug, entrances, fontPairs, motifs, musicTracks, occasions, scenes } from "./catalog";
import {
  addDays,
  applyWording,
  initialsOf,
  newEvent,
  mediaRef,
  occasionId,
  paletteChoice,
  recipeFromCard,
  starterRecipe,
  toneId,
  visualId,
  type Recipe,
} from "./recipe";

/**
 * EditorAction is the editor's skill API. Panels, the rule assistant and an
 * LLM all change a card only through these, so every change is typed,
 * validated and undoable. An LLM never writes raw card config.
 */

const s = (max = 600) => z.string().trim().min(1).max(max);
const txt = z.object({ en: s(), ur: z.string().trim().max(600).optional() });
const textField = z.enum(["host.line", "host.subline", "headline", "wording.greeting", "wording.body", "farewell.title", "farewell.body", "share.message"]);
const eventPatch = z
  .object({
    kind: eventKind,
    name: txt,
    subtitle: txt,
    date: z.iso.date(),
    time: s(60),
    venue: s(120),
    address: z.string().max(160),
    city: s(60),
    dressCode: txt,
    message: txt,
    mapQuery: s(160),
  })
  .partial();
const section = z.enum(["blessing", "scratch", "countdown", "schedule", "farewell", "rsvp"]);

export const editorAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("setOccasion"), occasion: occasionId }),
  z.object({ type: z.literal("setPeople"), primary: txt.optional(), secondary: txt.nullable().optional(), initials: z.string().max(4).optional() }),
  z.object({ type: z.literal("setText"), field: textField, value: txt }),
  z.object({ type: z.literal("setTone"), tone: toneId }),
  z.object({ type: z.literal("setEvent"), index: z.number().int().min(0).max(5), patch: eventPatch }),
  z.object({ type: z.literal("addEvent"), kind: eventKind, date: z.iso.date().optional() }),
  z.object({ type: z.literal("removeEvent"), index: z.number().int().min(0).max(5) }),
  z.object({ type: z.literal("setCity"), city: s(60) }),
  z.object({ type: z.literal("setDirection"), base: z.string().regex(/^[a-z0-9-]+$/) }),
  z.object({ type: z.literal("setPalette"), palette: paletteChoice }),
  z.object({ type: z.literal("setFonts"), pair: z.string() }),
  z.object({ type: z.literal("setVisual"), visual: visualId.nullable() }),
  z.object({ type: z.literal("setEntrance"), entrance: entranceKind.nullable() }),
  z.object({ type: z.literal("setMotif"), motif: motifKind.nullable() }),
  z.object({ type: z.literal("setMusic"), music: z.string().nullable() }),
  z.object({ type: z.literal("setSection"), section, on: z.boolean() }),
  z.object({ type: z.literal("setLocale"), default: z.enum(["en", "ur"]).optional(), bilingual: z.boolean().optional() }),
  z.object({ type: z.literal("setRsvp"), deadline: z.iso.date().optional(), maxGuests: z.number().int().min(1).max(50).optional() }),
  z.object({ type: z.literal("addWish"), text: s(300) }),
  /** Open a gallery design exactly as it is, to change everything about it. */
  z.object({ type: z.literal("loadCard"), slug: z.string().regex(/^[a-z0-9-]+$/) }),
  /** Exact words for any text on the card (path from the "Every word" list); null restores it. */
  z.object({ type: z.literal("setTextAt"), path: z.string().max(80), value: txt.nullable() }),
  /** Exact colour for any colour on the card (path from the "Every colour" list); null restores it. */
  z.object({ type: z.literal("setColourAt"), path: z.string().max(80), color: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable() }),
  z.object({ type: z.literal("resetOverrides"), what: z.enum(["texts", "colors", "media", "layout", "all"]) }),
  z.object({ type: z.literal("setLayout"), order: z.array(layoutBlock).min(1).max(5).optional(), schedules: z.enum(["after-each", "together"]).optional() }),
  /** Film or picture for a page: "opening", "closing" or an event index. */
  z.object({ type: z.literal("setMedia"), slot: z.union([z.enum(["opening", "closing"]), z.number().int().min(0).max(5)]), media: mediaRef.nullable() }),
]);
export type EditorAction = z.infer<typeof editorAction>;

export type ApplyResult = { recipe: Recipe; note?: string; error?: string };

const setIn = <T,>(obj: T, path: string, value: unknown): T => {
  const [head, ...rest] = path.split(".");
  const o = obj as Record<string, unknown>;
  return { ...o, [head]: rest.length ? setIn(o[head], rest.join("."), value) : value } as T;
};

/** Apply one action. Never throws; invalid requests come back with `error`. */
export function applyAction(r: Recipe, a: EditorAction): ApplyResult {
  switch (a.type) {
    case "setOccasion": {
      if (a.occasion === r.occasion) return { recipe: r };
      // Keep the visitor's names, city and first date; rebuild events and wording for the new occasion.
      const fresh = starterRecipe(a.occasion);
      const kinds = occasions.find((o) => o.id === a.occasion)!.kinds;
      const first = r.events[0].date;
      const events = kinds.map((k, i) => {
        const e = newEvent(k, addDays(first, i), r.city, i);
        const old = r.events[i];
        return old ? { ...e, venue: old.venue, address: old.address, mapQuery: old.mapQuery } : e;
      });
      const recipe = applyWording({ ...fresh, people: r.people, city: r.city, events, palette: r.palette, locale: r.locale, wishes: r.wishes, tone: r.tone }, r.tone);
      return { recipe, note: `Switched to ${occasions.find((o) => o.id === a.occasion)!.label.toLowerCase()} and refreshed the wording.` };
    }
    case "setPeople": {
      const people = { ...r.people };
      if (a.primary) people.primary = a.primary;
      if (a.secondary === null) delete people.secondary;
      else if (a.secondary) people.secondary = a.secondary;
      people.initials = a.initials ?? initialsOf(people.primary.en, people.secondary?.en);
      // Re-fill templated lines only when they still contain the old names.
      const old = [r.people.primary.en, r.people.secondary?.en].filter(Boolean) as string[];
      let next: Recipe = { ...r, people };
      const usesOld = (t: { en: string }) => old.some((n) => t.en.includes(n));
      if (usesOld(r.host.subline ?? { en: "" }) || usesOld(r.host.line) || usesOld(r.headline) || usesOld(r.wording.body)) next = applyWording(next);
      return { recipe: next };
    }
    case "setText": {
      if (a.field === "share.message") return { recipe: { ...r, share: a.value } };
      return { recipe: setIn(r, a.field, a.value) };
    }
    case "setTone":
      return { recipe: applyWording(r, a.tone), note: `Rewrote the wording in a ${a.tone} tone.` };
    case "setEvent": {
      if (!r.events[a.index]) return { recipe: r, error: `There is no event ${a.index + 1}.` };
      const events = r.events.map((e, i) => (i === a.index ? { ...e, ...a.patch } : e));
      return { recipe: { ...r, events } };
    }
    case "addEvent": {
      if (r.events.length >= 6) return { recipe: r, error: "A card holds up to six events. Add the rest as a wish and we'll plan it with you." };
      const last = r.events[r.events.length - 1];
      const e = newEvent(a.kind, a.date ?? addDays(last.date, 1), r.city, r.events.length);
      const events = [...r.events, { ...e, id: `${a.kind}-${r.events.length + 1}` }].sort((x, y) => x.date.localeCompare(y.date));
      return { recipe: { ...r, events }, note: `Added ${e.name.en}.` };
    }
    case "removeEvent": {
      if (r.events.length <= 1) return { recipe: r, error: "A card needs at least one event." };
      return {
        recipe: {
          ...r,
          events: r.events.filter((_, i) => i !== a.index),
          texts: shiftEventKeys(r.texts, a.index),
          colors: shiftEventKeys(r.colors, a.index),
          media: { ...r.media, events: shiftEventKeys(r.media.events, a.index) },
        },
      };
    }
    case "setCity":
      return { recipe: { ...r, city: a.city, events: r.events.map((e) => ({ ...e, city: a.city, mapQuery: e.venue && e.venue !== "Venue name" ? `${e.venue} ${a.city}` : a.city })) } };
    case "setDirection": {
      if (!cardConfigs[a.base]) return { recipe: r, error: "That design isn't in the collection." };
      const d = directionBySlug(a.base);
      return {
        recipe: { ...r, base: a.base, palette: { kind: "base" }, fonts: null, visual: null, entrance: null, motif: null, music: null, colors: {}, media: { events: {} } },
        note: d ? `Now in the ${d.title} style.` : undefined,
      };
    }
    case "setPalette":
      if (a.palette.kind === "house" && !cardConfigs[a.palette.slug]) return { recipe: r, error: "Unknown palette." };
      return { recipe: { ...r, palette: a.palette, colors: {} }, note: Object.keys(r.colors).length ? "New palette; your exact colour picks were cleared." : undefined };
    case "setFonts": {
      const pair = fontPairs.find((p) => p.id === a.pair);
      if (!pair) return { recipe: r, error: "Unknown font pair." };
      return { recipe: { ...r, fonts: { display: pair.display, body: pair.body } } };
    }
    case "setVisual":
      if (a.visual === "film" && !directionBySlug(r.base)?.footage) return { recipe: r, error: "This design has no film. Pick a footage design, or describe the film you'd like as a wish." };
      if (a.visual && a.visual !== "film" && a.visual !== "backdrop" && !scenes.some((x) => x.id === a.visual)) return { recipe: r, error: "Unknown scene." };
      return { recipe: { ...r, visual: a.visual, media: { ...r.media, opening: undefined } } };
    case "setEntrance":
      if (a.entrance && !entrances.some((x) => x.id === a.entrance)) return { recipe: r, error: "Unknown entrance." };
      return { recipe: { ...r, entrance: a.entrance } };
    case "setMotif":
      if (a.motif && !motifs.some((x) => x.id === a.motif)) return { recipe: r, error: "Unknown motif." };
      return { recipe: { ...r, motif: a.motif } };
    case "setMusic":
      if (a.music && a.music !== "off" && !musicTracks.some((x) => x.id === a.music)) return { recipe: r, error: "Unknown track." };
      return { recipe: { ...r, music: a.music } };
    case "setSection":
      return { recipe: { ...r, sections: { ...r.sections, [a.section]: a.on } } };
    case "setLocale":
      return { recipe: { ...r, locale: { default: a.default ?? r.locale.default, bilingual: a.bilingual ?? (a.default === "ur" ? true : r.locale.bilingual) } } };
    case "setRsvp":
      return { recipe: { ...r, rsvp: { deadline: a.deadline ?? r.rsvp.deadline, maxGuests: a.maxGuests ?? r.rsvp.maxGuests } } };
    case "addWish":
      if (r.wishes.length >= 20) return { recipe: r, error: "That's a lot of wishes! Put the rest in the notes when you send." };
      return { recipe: { ...r, wishes: [...r.wishes, a.text] }, note: "Added to your wish list for the studio." };
    case "loadCard": {
      const loaded = recipeFromCard(a.slug);
      if (!loaded) return { recipe: r, error: "That design isn't in the collection." };
      return { recipe: { ...loaded, wishes: r.wishes }, note: `Opened ${directionBySlug(a.slug)?.title ?? a.slug} exactly as designed. Change anything you like.` };
    }
    case "setTextAt": {
      const texts = { ...r.texts };
      if (a.value === null) delete texts[a.path];
      else texts[a.path] = a.value;
      return { recipe: { ...r, texts } };
    }
    case "setColourAt": {
      const colors = { ...r.colors };
      if (a.color === null) delete colors[a.path];
      else colors[a.path] = a.color.toUpperCase();
      return { recipe: { ...r, colors } };
    }
    case "resetOverrides": {
      const all = a.what === "all";
      return {
        recipe: {
          ...r,
          texts: all || a.what === "texts" ? {} : r.texts,
          colors: all || a.what === "colors" ? {} : r.colors,
          media: all || a.what === "media" ? { events: {} } : r.media,
          layout: all || a.what === "layout" ? null : r.layout,
        },
      };
    }
    case "setLayout": {
      const cur = r.layout ?? { order: [...defaultLayoutOrder], schedules: "after-each" as const };
      return { recipe: { ...r, layout: { order: a.order ?? cur.order, schedules: a.schedules ?? cur.schedules } } };
    }
    case "setMedia": {
      if (a.media?.kind === "upload" && a.media.type === "image" && typeof a.slot === "string") return { recipe: r, error: "The opening and closing take a video. Pictures can go on event pages." };
      if (typeof a.slot === "number") {
        if (!r.events[a.slot]) return { recipe: r, error: `There is no event ${a.slot + 1}.` };
        const events = { ...r.media.events };
        if (a.media) events[String(a.slot)] = a.media;
        else delete events[String(a.slot)];
        return { recipe: { ...r, media: { ...r.media, events } } };
      }
      const media = { ...r.media };
      if (a.media) media[a.slot] = a.media;
      else delete media[a.slot];
      return { recipe: { ...r, media } };
    }
  }
}

/** Removing event i shifts later events up: move their per-path overrides with them. */
function shiftEventKeys<T>(rec: Record<string, T>, removed: number): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [k, v] of Object.entries(rec)) {
    const m = /^(events\.)?(\d+)(.*)$/.exec(k);
    if (!m || (m[1] === undefined && !/^\d+$/.test(k))) {
      out[k] = v;
      continue;
    }
    const i = Number(m[2]);
    if (i === removed) continue;
    out[`${m[1] ?? ""}${i > removed ? i - 1 : i}${m[3]}`] = v;
  }
  return out;
}

/** Apply a list, collecting notes and errors. Invalid actions (from an LLM) are skipped. */
export function applyAll(r: Recipe, actions: unknown[]): { recipe: Recipe; notes: string[]; errors: string[] } {
  const notes: string[] = [];
  const errors: string[] = [];
  let cur = r;
  for (const raw of actions) {
    const parsed = editorAction.safeParse(raw);
    if (!parsed.success) {
      errors.push("Skipped a change I couldn't understand.");
      continue;
    }
    const res = applyAction(cur, parsed.data);
    cur = res.recipe;
    if (res.note) notes.push(res.note);
    if (res.error) errors.push(res.error);
  }
  return { recipe: cur, notes, errors };
}

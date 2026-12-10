import type { EntranceKind } from "@/engine/schema";
import { directions, entrances, fontPairs, motifs, musicTracks, occasions, scenes, type Mood } from "../catalog";
import { hexToOklch } from "../color";
import type { EditorAction } from "../actions";
import { darkWanted, parseCity, parseColours, parseDates, parseKind, parseMoods, parseNames, parseOccasion, parseTime, parseTone, parseVenue, rankDirections, recipeFromSentence } from "../intent";
import { type Recipe } from "../recipe";
import type { AssistantReply } from "./types";

/**
 * The on-device assistant. Deterministic: phrase tables → EditorActions.
 * Several requests in one message are all applied. Anything it can't do
 * becomes a wish for the studio, never a pretend answer.
 */

const has = (s: string, re: RegExp) => re.test(s);
const urduScript = /[؀-ۿ]/;

/** Things the editor can't make; captured as wishes. */
const UNSUPPORTED: [RegExp, string][] = [
  [/\b(photo|picture|pic|image|selfie|upload)s?\b/i, "Your own photos aren't in the editor yet."],
  [/\b(our|my|own) (video|film|clip|footage)\b/i, "Your own video needs the studio."],
  [/\b(3d|three.?d|cinematic journey|walk.?through)\b/i, "A 3D cinematic journey is made by the studio."],
  [/\b(website|web site|landing page|domain)\b/i, "Websites are made by the studio."],
  [/\b(guest list|send to (all|everyone)|bulk|whatsapp (blast|broadcast))\b/i, "Sending to your guest list is arranged by the studio."],
  [/\b(print|printed|paper card|hard copy)\b/i, "Printed cards aren't something we make in the editor."],
  [/\b(caricature|portrait|illustrat\w* (of )?us|draw us|cartoon of)\b/i, "A custom illustration of you is studio work."],
  [/\b(new|different|custom) (song|track|nasheed|qawwali)\b|\bour song\b/i, "A specific song needs the studio (and the rights to it)."],
  [/\b(logo|brand guide|brand colou?rs file)\b/i, "Your own logo is placed by the studio."],
];

const SECTION_WORDS: [RegExp, "blessing" | "scratch" | "countdown" | "schedule" | "farewell" | "rsvp"][] = [
  [/\b(blessing|bismillah|verse|ayat|quran)\b/i, "blessing"],
  [/\b(scratch|reveal)\b/i, "scratch"],
  [/\bcount ?down\b/i, "countdown"],
  [/\b(schedule|timeline|programme|program)\b/i, "schedule"],
  [/\b(farewell|thank you page|goodbye)\b/i, "farewell"],
  [/\b(rsvp|reply form)\b/i, "rsvp"],
];

const ENTRANCE_WORDS: [RegExp, EntranceKind][] = [
  [/\bcurtains?\b/i, "curtain"],
  [/\b(wax )?seal\b/i, "seal"],
  [/\bjharoka|shutters?|window\b/i, "jharoka"],
  [/\bribbon\b/i, "ribbon"],
  [/\b(scroll|parchment|nikahnama)\b/i, "scroll"],
  [/\b(lantern|kandeel|qandeel)\b/i, "lantern"],
  [/\b(bloom|flower|petals? burst)\b/i, "petals"],
  [/\b(gate|doors?)\b/i, "gate"],
  [/\b(stars|night sky|starfield)\b/i, "starfield"],
];

const SCENE_WORDS: [RegExp, (typeof scenes)[number]["id"]][] = [
  [/\bfireworks?\b/i, "fireworks"],
  [/\b(kaleidoscope|mirror.?work|truck art)\b/i, "kaleidoscope"],
  [/\b(rings?|bangles?)\b/i, "sketch-rings"],
  [/\b(arch|gold ink|calligraph)/i, "lineart-arch"],
  [/\b(mobile|crib|paper.?cut)\b/i, "papercut-mobile"],
  [/\b(sketch|pencil|couple drawing)\b/i, "sketch-couple"],
  [/\bblueprint\b/i, "blueprint"],
  [/\b(blocks?|house build|isometric)\b/i, "isometric-house"],
];

const bestFont = (m: Mood, current?: string) => fontPairs.filter((p) => p.moods.includes(m)).find((p) => p.display !== current) ?? fontPairs.find((p) => p.moods.includes(m));
const bestTrack = (m: Mood) => musicTracks.find((t) => t.moods[0] === m) ?? musicTracks.find((t) => t.moods.includes(m));

export function respondWithRules(message: string, recipe: Recipe, opts: { first?: boolean } = {}): AssistantReply {
  const s = message.trim();
  const actions: EditorAction[] = [];
  const said: string[] = [];
  const suggestions = new Set<string>();

  if (!s) return { reply: "Tell me about your event: who, what, when and where, and the feeling you want.", actions, suggestions: ["A nikah in Lahore", "A fun mehndi", "A birthday party"] };

  // 1. A description of the whole event → rebuild the card from it.
  const describes = parseOccasion(s) && (parseDates(s).length > 0 || parseNames(s, parseOccasion(s)) !== null || s.split(/\s+/).length > 7);
  const editing = /\b(add|another|also|change|instead|remove|move|moved|reschedule|shift|postpone|push|bring forward|update|edit|fix|correct|rename|set)\b/i.test(s);
  if (opts.first || (describes && !editing)) {
    const u = recipeFromSentence(s);
    const top = u.ranked.slice(0, 3);
    const got = u.understood.length ? `Got it: ${u.understood.join(", ")}.` : "Here's a first draft.";
    const ask = u.missing.length ? ` Tell me ${u.missing.join(" and ")} when you can.` : "";
    const urdu = u.recipe.people.primary.ur ? "" : " If you'd like the names in Urdu too, type them in Urdu.";
    return {
      reply: `${got} I started you in ${top[0].title} (${top[0].blurb.toLowerCase()}). You can also try ${top[1].title} or ${top[2].title} below.${ask}${urdu}`,
      actions: [],
      replace: u.recipe,
      directions: top.map((d) => d.slug),
      suggestions: ["Make it more elegant", "Use a dark palette", "Formal wording", "Open with a wax seal"],
    };
  }

  // 1b. Exact wording for one line: "make the headline: Two hearts, one promise".
  const line = /\b(headline|heading|title|tagline|greeting|invitation line|main message|message|farewell(?: title)?|whatsapp message|share message)\b\s*(?:to|:|=|should be|should say|says?|as|reads?)\s*["“'‘]?(.{2,200}?)["”'’]?\s*$/i.exec(s);
  if (line && !(parseTone(line[2]) && line[2].trim().split(/\s+/).length <= 3)) {
    const which = line[1].toLowerCase();
    const field =
      /headline|heading|title|tagline/.test(which) && !/farewell/.test(which)
        ? "headline"
        : /greeting|invitation line/.test(which)
          ? "wording.greeting"
          : /farewell/.test(which)
            ? "farewell.title"
            : /whatsapp|share/.test(which)
              ? "share.message"
              : "wording.body";
    const value = line[2].trim();
    return {
      reply: `Done: the ${which} now reads “${value}”. Add the Urdu version in the Words tab if you'd like both languages.`,
      actions: [{ type: "setText", field, value: { en: value } }],
      suggestions: ["Formal wording", "Show me other styles"],
    };
  }

  // 2. Unsupported requests become wishes.
  for (const [re, why] of UNSUPPORTED) {
    if (has(s, re)) {
      // Keep just the clause that asks for it ("…, and can you add our couple photo?" → "can you add our couple photo").
      const clause = s.split(/[,;.!?]|\band\b|\balso\b/i).map((x) => x.trim()).find((x) => re.test(x)) ?? s;
      actions.push({ type: "addWish", text: clause.replace(/^(can|could|would) you (please )?/i, "").replace(/^./, (c) => c.toUpperCase()).slice(0, 300) });
      said.push(`${why} I've added it to your wish list, and the studio will follow up when you send the card.`);
      break;
    }
  }

  // 3. Occasion switch.
  const occ = /\b(make it|switch to|change to|it'?s (an?|actually)|instead)\b/i.test(s) ? parseOccasion(s) : null;
  if (occ && occ !== recipe.occasion) {
    actions.push({ type: "setOccasion", occasion: occ });
    said.push(`Switched to a ${occasions.find((o) => o.id === occ)!.label.toLowerCase()}.`);
  }

  // 4. Names (Latin or Urdu script).
  if (urduScript.test(s)) {
    const parts = s.split(/\s+(?:اور|&|و)\s+|,\s*/).map((x) => x.replace(/[^؀-ۿ\s]/g, "").trim()).filter(Boolean);
    if (parts.length) {
      actions.push({
        type: "setPeople",
        primary: { ...recipe.people.primary, ur: parts[0] },
        ...(recipe.people.secondary && parts[1] ? { secondary: { ...recipe.people.secondary, ur: parts[1] } } : {}),
      });
      said.push("Added the Urdu spelling.");
    }
  } else if (/\b(names? (is|are)|call (us|them|him|her)|rename|it'?s for)\b/i.test(s)) {
    const n = parseNames(s.replace(/names? (is|are)/i, "for"), recipe.occasion);
    if (n) {
      actions.push({ type: "setPeople", primary: { en: n.a }, secondary: n.b ? { en: n.b } : recipe.occasion === "corporate" ? null : undefined });
      said.push(`Names set to ${n.b ? `${n.a} & ${n.b}` : n.a}.`);
      suggestions.add("Type the names in Urdu");
    }
  }

  // 5. Events: add / remove / date / time / venue.
  const kind = parseKind(s);
  const dates = parseDates(s);
  const time = parseTime(s);
  const findIndex = () => {
    if (kind) {
      const i = recipe.events.findIndex((e) => e.kind === kind);
      if (i >= 0) return i;
    }
    const ord = /\b(first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|6th)\b/i.exec(s)?.[1].toLowerCase();
    const map: Record<string, number> = { first: 0, "1st": 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, fifth: 4, "5th": 4, sixth: 5, "6th": 5 };
    return ord ? map[ord] : 0;
  };
  if (/\b(add|plus|also have|another)\b/i.test(s) && kind && !SECTION_WORDS.some(([re]) => re.test(s))) {
    actions.push({ type: "addEvent", kind, date: dates[0] });
    said.push(`Added a ${kind}${dates[0] ? ` on ${new Date(`${dates[0]}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}` : ""}.`);
  } else if (/\b(remove|delete|drop|no)\b/i.test(s) && kind && recipe.events.some((e) => e.kind === kind)) {
    actions.push({ type: "removeEvent", index: recipe.events.findIndex((e) => e.kind === kind) });
    said.push(`Removed the ${kind}.`);
  } else {
    const i = findIndex();
    const patch: Record<string, string> = {};
    if (dates[0] && !/\b(rsvp|reply by)\b/i.test(s)) patch.date = dates[0];
    if (time) patch.time = time;
    const venue = parseVenue(s);
    if (venue) patch.venue = venue;
    if (Object.keys(patch).length && recipe.events[i]) {
      actions.push({ type: "setEvent", index: i, patch });
      said.push(`Updated the ${recipe.events[i].name.en}${patch.date ? " date" : ""}${patch.time ? " time" : ""}${patch.venue ? " venue" : ""}.`);
      if (patch.date) {
        const fmt = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
        const before = recipe.events.slice(0, i).find((e) => e.date > patch.date);
        const after = recipe.events.slice(i + 1).find((e) => e.date < patch.date);
        const clash = before ?? after;
        if (clash) said.push(`Heads up: the ${clash.name.en} is on ${fmt(clash.date)}, so the order looks off. Tell me its new date too, e.g. "move the ${clash.name.en.toLowerCase()} to …".`);
      }
    }
  }
  const rsvpDate = /\b(rsvp|reply by)\b/i.test(s) ? dates[0] : undefined;
  if (rsvpDate) {
    actions.push({ type: "setRsvp", deadline: rsvpDate });
    said.push("Updated the reply-by date.");
  }

  const city = parseCity(s);
  if (city && city !== recipe.city) {
    actions.push({ type: "setCity", city });
    said.push(`Moved it to ${city}.`);
  }

  // 6. Wording tone.
  const tone = /\b(wording|words|tone|text|message|language)\b/i.test(s) || /\b(more|less) (formal|fun|playful|warm)\b/i.test(s) ? parseTone(s.replace(/less formal/i, "warm")) : null;
  if (tone) {
    actions.push({ type: "setTone", tone });
    said.push(`Rewrote the wording to sound ${tone}.`);
  }

  // 7. Language.
  if (/\b(urdu first|in urdu|urdu default)\b/i.test(s)) {
    actions.push({ type: "setLocale", default: "ur", bilingual: true });
    said.push("Urdu now opens first, with an English switch.");
  } else if (/\b(english only|no urdu|without urdu)\b/i.test(s)) {
    actions.push({ type: "setLocale", default: "en", bilingual: false });
    said.push("English only now.");
  } else if (/\b(add urdu|bilingual|both languages)\b/i.test(s)) {
    actions.push({ type: "setLocale", bilingual: true });
    said.push("The English/Urdu switch is on.");
  }

  // 8. Direction by name, or "show other styles".
  const named = directions.find((d) => new RegExp(`\\b${d.title}\\b`, "i").test(s));
  if (named && named.slug !== recipe.base) {
    actions.push({ type: "setDirection", base: named.slug });
    said.push(`Switched to the ${named.title} style.`);
  }
  let directionsOut: string[] | undefined;
  if (/\b(other|different|more) (styles?|designs?|options|looks?|ideas)\b|\bshow me\b/i.test(s)) {
    const ranked = rankDirections(recipe.occasion, parseMoods(s), parseColours(s), darkWanted(s)).filter((d) => d.slug !== recipe.base);
    directionsOut = ranked.slice(0, 3).map((d) => d.slug);
    said.push(`Here are three other directions: ${ranked.slice(0, 3).map((d) => d.title).join(", ")}. Tap one to try it.`);
  }

  // 9. Colour and light/dark.
  const colours = parseColours(s).filter((c) => !/\b(gold|silver)\b/i.test(s) || parseColours(s).length === 1 || c !== parseColours(s)[1]);
  const wantDark = /\b(dark|darker|night|moody)\b/i.test(s) ? true : /\b(light|lighter|brighter|airy|pastel)\b/i.test(s) ? false : undefined;
  const isColourTalk = /\b(colou?rs?|palette|theme|make it|more|use|in|dark|light|shade|tone)\b/i.test(s) || colours.length > 0;
  if (isColourTalk && (colours.length || wantDark !== undefined) && !SCENE_WORDS.some(([re]) => re.test(s) && /\b(ring|arch)/i.test(s))) {
    const current = recipe.palette.kind === "custom" ? recipe.palette : null;
    const baseDark = directions.find((d) => d.slug === recipe.base)?.tone === "dark";
    const color = colours[0] ?? current?.color ?? "#B08A3E";
    const mode = wantDark !== undefined ? (wantDark ? "dark" : "light") : current?.mode ?? ((hexToOklch(color)?.l ?? 0.5) < 0.3 || baseDark ? "dark" : "light");
    actions.push({ type: "setPalette", palette: { kind: "custom", color, mode } });
    said.push(`New ${mode} palette built around ${colours.length ? "that colour" : "your colour"}. I checked every line is readable.`);
  } else if (/\b(original|default|designer'?s?) (colou?rs?|palette)\b/i.test(s)) {
    actions.push({ type: "setPalette", palette: { kind: "base" } });
    said.push("Back to the designer's palette.");
  }

  // 10. Mood → fonts (and a direction hint).
  const moodsAsked = /\b(more|less|make it|feel|look|style|vibe|font|type|typography)\b/i.test(s) ? parseMoods(s) : [];
  if (moodsAsked.length && !tone) {
    const pair = bestFont(moodsAsked[0], recipe.fonts?.display);
    if (pair) {
      actions.push({ type: "setFonts", pair: pair.id });
      said.push(`Changed the type to ${pair.display} with ${pair.body} for a ${moodsAsked[0]} feel.`);
    }
  }
  if (/\b(font|typeface|type|lettering)\b/i.test(s) && !moodsAsked.length) {
    const i = fontPairs.findIndex((p) => p.display === recipe.fonts?.display);
    const pair = fontPairs[(i + 1) % fontPairs.length];
    actions.push({ type: "setFonts", pair: pair.id });
    said.push(`Trying ${pair.display} with ${pair.body}.`);
  }

  // 11. Entrance, scene, motif, music.
  const openWords = /\b(open|opens|opening|entrance|start|starts|begin|tap|unlock)\b/i.test(s);
  if (openWords) {
    const e = ENTRANCE_WORDS.find(([re]) => re.test(s))?.[1];
    if (e) {
      actions.push({ type: "setEntrance", entrance: e });
      said.push(`It now opens with: ${entrances.find((x) => x.id === e)!.gesture.toLowerCase()}.`);
    }
  }
  const sceneHit = SCENE_WORDS.find(([re]) => re.test(s))?.[1];
  if (sceneHit && /\b(scene|animation|animated|show|use|with|add|visual|background)\b/i.test(s) && !openWords) {
    actions.push({ type: "setVisual", visual: sceneHit });
    said.push(`The signature animation is now ${scenes.find((x) => x.id === sceneHit)!.label.toLowerCase()}.`);
  } else if (/\b(film|video|footage)\b/i.test(s) && /\b(use|show|want|with|back)\b/i.test(s)) {
    actions.push({ type: "setVisual", visual: "film" });
    said.push("Using the film for this design. The studio shoots a fresh version for your order.");
  } else if (/\b(no animation|simple background|plain background|static)\b/i.test(s)) {
    actions.push({ type: "setVisual", visual: "backdrop" });
    said.push("Switched to a calm painted background.");
  }
  const motif = motifs.find((m) => m.id !== "none" && new RegExp(`\\b${m.label}\\b`, "i").test(s) && /\b(float|falling|motif|add|with|sprinkle)\b/i.test(s));
  if (motif) {
    actions.push({ type: "setMotif", motif: motif.id });
    said.push(`Added floating ${motif.label.toLowerCase()}.`);
  } else if (/\bno (motif|floating|petals|confetti)\b/i.test(s)) {
    actions.push({ type: "setMotif", motif: "none" });
    said.push("Removed the floating motif.");
  }
  if (/\b(no|without|turn off|mute) (music|song|sound)\b/i.test(s)) {
    actions.push({ type: "setMusic", music: "off" });
    said.push("Music is off.");
  } else if (/\b(music|song|track|tune)\b/i.test(s)) {
    const m = parseMoods(s)[0];
    const track = m ? bestTrack(m) : musicTracks[(musicTracks.findIndex((t) => t.id === recipe.music) + 1) % musicTracks.length];
    if (track) {
      actions.push({ type: "setMusic", music: track.id });
      said.push(`Music: ${track.label} (${track.mood.toLowerCase()}). Press play on the card to hear it.`);
    }
  }

  // 12. Sections on/off.
  for (const [re, sec] of SECTION_WORDS) {
    if (!re.test(s)) continue;
    if (/\b(remove|hide|no|without|turn off|skip|drop)\b/i.test(s)) {
      actions.push({ type: "setSection", section: sec, on: false });
      said.push(`Hid the ${sec} page.`);
    } else if (/\b(add|show|include|turn on|with)\b/i.test(s)) {
      actions.push({ type: "setSection", section: sec, on: true });
      said.push(`Added the ${sec} page.`);
    }
  }

  if (!actions.length && !directionsOut) {
    return {
      reply:
        "I didn't catch a change there. Try things like \"make it emerald and gold\", \"more playful\", \"add a mehndi on 14 November\", \"open with curtains\", \"formal wording\" or \"no music\". If it's something special, describe it and I'll add it to your wish list for the studio.",
      actions,
      suggestions: ["Make it more elegant", "Use a dark palette", "Add another event", "Show me other styles"],
    };
  }
  for (const x of ["Show me other styles", "Formal wording", "Try a different font", "Change the music"]) if (suggestions.size < 3) suggestions.add(x);
  return { reply: said.join(" "), actions, suggestions: [...suggestions], directions: directionsOut };
}

/**
 * A visitor's document (PDF, Word, text): read on the device. A first document
 * sets up the whole card; later ones fill in names, dates, times and city.
 */
export function respondToDocument(name: string, text: string, recipe: Recipe, opts: { first?: boolean } = {}): AssistantReply {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return { reply: `I couldn't find any text in “${name}”. If it's a scan or a picture, type the key details here instead.`, actions: [], suggestions: [] };
  if (opts.first) {
    const u = recipeFromSentence(clean.slice(0, 4000));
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
  const occ = parseOccasion(clean);
  const names = parseNames(clean, occ ?? recipe.occasion);
  if (names) {
    actions.push({ type: "setPeople", primary: { en: names.a }, ...(names.b ? { secondary: { en: names.b } } : {}) });
    found.push(names.b ? `${names.a} & ${names.b}` : names.a);
  }
  const dates = parseDates(clean);
  dates.slice(0, recipe.events.length).forEach((date, i) => actions.push({ type: "setEvent", index: i, patch: { date } }));
  if (dates.length) found.push(dates.length === 1 ? "the date" : `${Math.min(dates.length, recipe.events.length)} dates`);
  const time = parseTime(clean);
  if (time) {
    actions.push({ type: "setEvent", index: 0, patch: { time } });
    found.push(time);
  }
  const city = parseCity(clean);
  if (city && city !== recipe.city) {
    actions.push({ type: "setCity", city });
    found.push(city);
  }
  const venue = parseVenue(clean);
  if (venue) {
    actions.push({ type: "setEvent", index: 0, patch: { venue } });
    found.push(venue);
  }
  if (!actions.length)
    return {
      reply: `I read “${name}” but didn't spot names, dates or a city. Tell me what to take from it, or turn on the online assistant for richer help.`,
      actions,
      suggestions: [],
    };
  return {
    reply: `From “${name}” I filled in ${found.join(", ")}. Check the Words and Events tabs to fine-tune.${occ && occ !== recipe.occasion ? ` It looks like a ${occ}: say "make it a ${occ}" to switch.` : ""}`,
    actions,
    suggestions: ["Formal wording", "Show me other styles"],
  };
}

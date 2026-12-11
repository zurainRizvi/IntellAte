import { directions } from "@/editor/catalog";
/**
 * Runs scripts/editor/assistant-cases.json: realistic visitor messages written
 * independently of the assistant's code (so the rules aren't graded on their
 * own homework). Run: tsx scripts/editor/check-assistant-blind.ts [cases.json]
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { applyAll } from "@/editor/actions";
import { respondWithRules } from "@/editor/assistant/rules";
import { composeCard, recipeFromCard, starterRecipe, type Recipe } from "@/editor/recipe";

type Expect = Record<string, unknown>;
type Case = { id: string; start: string; say: string; expect: Expect };
const TODAY = new Date("2027-01-05T12:00:00");
const file = process.argv[2] ?? path.join(__dirname, "assistant-cases.json");
const cases = JSON.parse(readFileSync(file, "utf8")) as Case[];

const begin = (start: string): { r: Recipe; first: boolean } => {
  if (start === "first") return { r: starterRecipe("wedding", TODAY), first: true };
  const first = (msg: string) => respondWithRules(msg, starterRecipe("wedding", TODAY), { first: true, today: TODAY }).replace!;
  if (start === "nikah") return { r: first("A calm navy nikah for Amal and Hadi in Lahore on 16 October 2027 at 4 pm at Pearl Garden Hall"), first: false };
  if (start === "wedding") return { r: first("Shaadi of Ayaan and Zara: mehndi 19 Nov 2027, baraat 20 Nov, walima 21 Nov in Islamabad"), first: false };
  const g = recipeFromCard(start.replace(/^gallery:/, ""));
  if (!g) throw new Error(`unknown start ${start}`);
  return { r: g, first: false };
};

let fail = 0;
for (const c of cases) {
  const problems: string[] = [];
  let reply = "";
  try {
    const { r: r0, first } = begin(c.start);
    const a = respondWithRules(c.say, r0, { first, today: TODAY });
    reply = a.reply;
    let r = a.replace ?? r0;
    const res = applyAll(r, a.actions);
    if (res.errors.length) problems.push(`invalid: ${res.errors.join("; ")}`);
    r = res.recipe;
    composeCard(r);
    const ev = (k: string) => r.events.find((e) => e.kind === k);
    const x = c.expect;
    const check = (cond: boolean, what: string) => cond || problems.push(what);
    for (const [k, v] of Object.entries(x)) {
      const o = v as Record<string, string>;
      switch (k) {
        case "names": check(`${r.people.primary.en}|${r.people.secondary?.en ?? ""}` === v, `names ${r.people.primary.en}|${r.people.secondary?.en ?? ""}`); break;
        case "occasion": check(r.occasion === v, `occasion ${r.occasion}`); break;
        case "city": check(r.city.toLowerCase() === String(v).toLowerCase(), `city ${r.city}`); break;
        case "eventDate": check(ev(o.kind)?.date === o.date, `${o.kind} date ${ev(o.kind)?.date}`); break;
        case "eventTime": check(ev(o.kind)?.time === o.time, `${o.kind} time ${ev(o.kind)?.time}`); break;
        case "eventVenue": check((ev(o.kind)?.venue ?? "").toLowerCase().includes(o.includes.toLowerCase()), `${o.kind} venue ${ev(o.kind)?.venue}`); break;
        case "eventAddress": check((ev(o.kind)?.address ?? "").toLowerCase().includes(o.includes.toLowerCase()), `${o.kind} address ${ev(o.kind)?.address}`); break;
        case "eventsCount": check(r.events.length === v, `events ${r.events.length}`); break;
        case "hasEvent": check(!!ev(String(v)), `no ${v}`); break;
        case "noEvent": check(!ev(String(v)), `still has ${v}`); break;
        // A custom palette's mode, or the chosen design's own tone.
        case "paletteMode": check((r.palette.kind === "custom" ? r.palette.mode : directions.find((d) => d.slug === (r.palette.kind === "house" ? r.palette.slug : r.base))?.tone) === v, `palette ${JSON.stringify(r.palette)} base ${r.base}`); break;
        case "paletteChanged": check((JSON.stringify(r.palette) !== JSON.stringify(r0.palette)) === (v !== false), v === false ? "palette changed" : "palette unchanged"); break;
        case "basePalette": check(r.palette.kind === "base", `palette ${r.palette.kind}`); break;
        case "tone": check(r.tone === v, `tone ${r.tone}`); break;
        case "localeDefault": check(r.locale.default === v, `locale ${r.locale.default}`); break;
        case "musicOff": check(r.music === "off", `music ${r.music}`); break;
        case "musicOn": check(r.music !== "off", `music ${r.music}`); break;
        case "entrance": check(r.entrance === v, `entrance ${r.entrance}`); break;
        case "visual": check(r.visual === v, `visual ${r.visual}`); break;
        case "motif": check(r.motif === v, `motif ${r.motif}`); break;
        case "section": check(r.sections[o.name as keyof Recipe["sections"]] === (v as unknown as { on: boolean }).on, `section ${o.name}=${r.sections[o.name as keyof Recipe["sections"]]}`); break;
        case "layoutFirst": check(r.layout?.order[0] === v, `layout ${r.layout?.order.join(",")}`); break;
        case "schedulesTogether": check(r.layout?.schedules === "together", `schedules ${r.layout?.schedules}`); break;
        case "headline": check(r.headline.en === v, `headline ${r.headline.en}`); break;
        case "fontChanged": check(JSON.stringify(r.fonts) !== JSON.stringify(r0.fonts), "font unchanged"); break;
        case "base": check(r.base === v, `base ${r.base}`); break;
        case "stylesOffered": check((a.directions?.length ?? 0) > 0, "no styles offered"); break;
        case "wish": check(r.wishes.length > r0.wishes.length, "no wish"); break;
        // Noting a wish for the studio isn't a change to the card.
        case "noChange": check(!a.actions.some((y) => y.type !== "addWish") && !a.replace, `changed: ${a.actions.map((y) => y.type)}`); break;
        case "undo": check(a.undo === "undo", "no undo"); break;
        case "replyMatches": check(new RegExp(String(v), "i").test(a.reply), `reply !~ /${v}/`); break;
        case "replyNotMatches": check(!new RegExp(String(v), "i").test(a.reply), `reply ~ /${v}/`); break;
        default: problems.push(`unknown check ${k}`);
      }
    }
  } catch (e) {
    problems.push(`threw ${(e as Error).message}`);
  }
  if (problems.length) {
    fail++;
    console.log(`✗ ${c.id} [${c.start}] "${c.say}"\n    ${problems.join("; ")}\n    reply: ${reply.slice(0, 150)}`);
  }
}
console.log(`\n${cases.length - fail}/${cases.length} blind cases pass.`);
if (fail) process.exitCode = 1;

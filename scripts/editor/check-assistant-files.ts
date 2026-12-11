/**
 * Runs scripts/editor/assistant-references.json: messages with photos and
 * videos (used on the card, or kept as a reference), written independently of
 * the code. Run: tsx scripts/editor/check-assistant-files.ts [cases.json]
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { applyAll } from "@/editor/actions";
import { slotsOf, type FileInfo, type Slot } from "@/editor/assistant/files";
import { respondWithFiles, respondWithRules } from "@/editor/assistant/rules";
import { composeCard, starterRecipe, type Recipe } from "@/editor/recipe";

type F = { name: string; kind: "image" | "video" | "doc"; role?: "use" | "reference" | "unused"; slot?: string; colors?: string[] };
type Case = { id: string; start: "nikah" | "wedding" | "first"; had?: F[]; attach?: F[]; say: string; expect: Record<string, unknown> };

const TODAY = new Date("2027-01-05T12:00:00");
const file = process.argv[2] ?? path.join(__dirname, "assistant-references.json");
const cases = JSON.parse(readFileSync(file, "utf8")) as Case[];
const first = (msg: string) => respondWithRules(msg, starterRecipe("wedding", TODAY), { first: true, today: TODAY }).replace!;
const begin = (start: Case["start"]): Recipe =>
  start === "nikah"
    ? first("A calm navy nikah for Amal and Hadi in Lahore on 16 October 2027 at 4 pm at Pearl Garden Hall")
    : start === "wedding"
      ? first("Shaadi of Ayaan and Zara: mehndi 19 Nov 2027, baraat 20 Nov, walima 21 Nov in Islamabad")
      : starterRecipe("wedding", TODAY);

const slotOf = (s: string | undefined, r: Recipe): Slot | null => {
  if (!s) return null;
  if (s === "opening" || s === "closing") return s;
  const kind = s.replace(/^event:/, "");
  const i = r.events.findIndex((e) => e.kind === kind);
  return i >= 0 ? i : null;
};
const slotText = (s: Slot, r: Recipe) => (typeof s === "number" ? `event:${r.events[s]?.kind}` : s);

let fail = 0;
for (const c of cases) {
  const problems: string[] = [];
  let reply = "";
  try {
    let r0 = begin(c.start);
    const id = (name: string, k: number, pre: string) => `${pre}${k}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 20)}`.replace(/-+$/, "").padEnd(6, "x");
    const had: FileInfo[] = (c.had ?? []).map((f, k) => ({ id: id(f.name, k, "h"), name: f.name, kind: f.kind, role: f.role === "unused" ? undefined : f.role, colors: f.colors }));
    const attached: FileInfo[] = (c.attach ?? []).map((f, k) => ({ id: id(f.name, k, "a"), name: f.name, kind: f.kind, colors: f.colors }));
    // Files already on the card.
    (c.had ?? []).forEach((f, k) => {
      const s = f.role === "use" ? slotOf(f.slot, r0) : null;
      if (s !== null && f.kind !== "doc") r0 = applyAll(r0, [{ type: "setMedia", slot: s, media: { kind: "upload", id: had[k].id, name: f.name, type: f.kind === "video" ? "video" : "image" } }]).recipe;
    });
    const a = respondWithFiles(c.say, r0, { first: c.start === "first", today: TODAY, files: { attached, had } });
    reply = a.reply;
    const res = applyAll(a.replace ?? r0, a.actions);
    if (res.errors.length) problems.push(`invalid: ${res.errors.join("; ")}`);
    const r = res.recipe;
    composeCard(r);

    const all = [...had, ...attached];
    const role = new Map(all.map((f) => [f.name, f.role as string | undefined]));
    const aspects = new Map(all.map((f) => [f.name, f.aspects ?? []]));
    for (const u of a.files ?? []) {
      const f = all.find((x) => x.id === u.id)!;
      role.set(f.name, u.role);
      aspects.set(f.name, u.aspects ?? []);
    }
    const placed = slotsOf(r);
    const where = (name: string) => {
      const f = all.find((x) => x.name === name);
      const s = f ? placed.get(f.id) : undefined;
      return s === undefined ? null : slotText(s, r);
    };
    const x = c.expect;
    const check = (cond: boolean, what: string) => cond || problems.push(what);
    for (const [k, v] of Object.entries(x)) {
      switch (k) {
        case "references": for (const n of v as string[]) check(role.get(n) === "reference" && !where(n), `${n} not a reference (${role.get(n)}, ${where(n)})`); break;
        case "notReferences": for (const n of v as string[]) check(role.get(n) !== "reference", `${n} is a reference`); break;
        case "used": for (const u of v as { name: string; slot: string }[]) check(u.slot === "any" ? !!where(u.name) : where(u.name) === u.slot, `${u.name} at ${where(u.name)}, wanted ${u.slot}`); break;
        case "notUsed": for (const n of v as string[]) check(!where(n), `${n} used at ${where(n)}`); break;
        case "aspects": for (const [n, want] of Object.entries(v as Record<string, string[]>)) check(want.every((w) => (aspects.get(n) ?? []).includes(w as never)), `${n} aspects ${JSON.stringify(aspects.get(n))}`); break;
        case "paletteFrom": {
          const f = all.find((y) => y.name === v);
          check(r.palette.kind === "custom" && !!f?.colors?.map((h) => h.toUpperCase()).includes(r.palette.color.toUpperCase()), `palette ${JSON.stringify(r.palette)}`);
          break;
        }
        case "paletteChanged": check((JSON.stringify(r.palette) !== JSON.stringify(r0.palette)) === (v !== false), v === false ? "palette changed" : "palette unchanged"); break;
        case "asks": check(/\?/.test(reply) && !(a.files ?? []).some((u) => u.role === "use"), "didn't ask"); break;
        case "noCardChange": {
          const strip = (y: Recipe) => JSON.stringify({ ...y, media: undefined, wishes: undefined });
          check(strip(r) === strip(r0), "card changed");
          break;
        }
        case "names": check(`${r.people.primary.en}|${r.people.secondary?.en ?? ""}` === v, `names ${r.people.primary.en}|${r.people.secondary?.en ?? ""}`); break;
        case "eventDate": {
          const o = v as { kind: string; date: string };
          check(r.events.find((e) => e.kind === o.kind)?.date === o.date, `${o.kind} date ${r.events.find((e) => e.kind === o.kind)?.date}`);
          break;
        }
        case "entrance": check(r.entrance === v, `entrance ${r.entrance}`); break;
        case "motif": check(r.motif === v, `motif ${r.motif}`); break;
        case "replyMatches": check(new RegExp(String(v), "i").test(reply), `reply !~ /${v}/`); break;
        case "replyNotMatches": check(!new RegExp(String(v), "i").test(reply), `reply ~ /${v}/`); break;
        default: problems.push(`unknown expectation ${k}`);
      }
    }
  } catch (e) {
    problems.push(`threw: ${(e as Error).message}`);
  }
  if (problems.length) {
    fail++;
    console.log(`✗ ${c.id} [${c.start}] ${JSON.stringify(c.say)} ${c.attach?.length ? `+ ${c.attach.map((f) => f.name).join(", ")}` : ""}`);
    console.log(`    ${problems.join("; ")}`);
    console.log(`    reply: ${reply.slice(0, 200)}`);
  }
}
console.log(`${cases.length - fail}/${cases.length} reference cases pass.`);
process.exit(fail ? 1 : 0);

/**
 * Collect what the on-device assistant missed and learned, from requests
 * visitors sent, into one JSONL file the owner can review and feed to the
 * IntellAte LLM (~/LLM) as examples of "visitor phrase → editor actions".
 *
 * Sources (any or both):
 *   - .data/requests/*.json            (requests saved in local development)
 *   - a CSV export of the inbox Sheet  (File → Download → CSV), passed as an argument
 *
 *   tsx scripts/editor/export-lessons.ts [sheet.csv]
 *
 * Output: .data/assistant-lessons.jsonl, one line each:
 *   {"source":"intellate-editor","type":"lesson","phrase":"…","actions":[…],"seen":3}
 *   {"source":"intellate-editor","type":"missed","phrase":"…","seen":2}
 * "missed" lines are phrases nobody has shown the meaning of yet: the best
 * ones to add as rules (scripts/editor/check-assistant.ts) or LLM exercises.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { editorAction } from "@/editor/actions";

const ROOT = path.resolve(__dirname, "../..");
const lessons = new Map<string, { phrase: string; actions: unknown[]; seen: number }>();
const missed = new Map<string, number>();

function addLine(line: string) {
  const l = /^Assistant lesson: (.+)$/.exec(line.trim());
  if (l) {
    try {
      const x = JSON.parse(l[1]) as { phrase: string; actions: unknown[] };
      if (typeof x.phrase !== "string" || !Array.isArray(x.actions) || !x.actions.every((a) => editorAction.safeParse(a).success)) return;
      const key = x.phrase.toLowerCase();
      const prev = lessons.get(key);
      lessons.set(key, { phrase: x.phrase, actions: x.actions, seen: (prev?.seen ?? 0) + 1 });
    } catch {}
    return;
  }
  const m = /^Assistant missed: (.+)$/.exec(line.trim());
  if (m) missed.set(m[1].trim(), (missed.get(m[1].trim()) ?? 0) + 1);
}

const dir = path.join(ROOT, ".data/requests");
if (existsSync(dir)) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    try {
      const data = JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { summary?: string[] };
      (data.summary ?? []).forEach(addLine);
    } catch {}
  }
}

const csv = process.argv[2];
if (csv) {
  // The Summary cell holds one item per line; CSV quotes double their inner quotes.
  for (const line of readFileSync(csv, "utf8").replace(/""/g, '"').split(/\r?\n/)) {
    const at = line.search(/Assistant (lesson|missed): /);
    if (at >= 0) addLine(line.slice(at).replace(/",?$/, ""));
  }
}

// A missed phrase that was later learned isn't "missed" any more.
for (const k of lessons.keys()) for (const m of missed.keys()) if (m.toLowerCase() === k) missed.delete(m);

const out = [
  ...[...lessons.values()].sort((a, b) => b.seen - a.seen).map((x) => ({ source: "intellate-editor", type: "lesson", ...x })),
  ...[...missed.entries()].sort((a, b) => b[1] - a[1]).map(([phrase, seen]) => ({ source: "intellate-editor", type: "missed", phrase, seen })),
];
const file = path.join(ROOT, ".data/assistant-lessons.jsonl");
writeFileSync(file, out.map((x) => JSON.stringify(x)).join("\n") + (out.length ? "\n" : ""), "utf8");
console.log(`${lessons.size} lessons and ${missed.size} missed phrases → ${path.relative(ROOT, file)}`);

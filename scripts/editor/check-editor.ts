/**
 * Editor gate. Run:
 *   ~/.intellate-tools/node_modules/.bin/tsx --tsconfig tsconfig.json scripts/editor/check-editor.ts
 *
 * Composes every occasion × every direction × palette choices (direction's own,
 * every house palette, and custom colours in light and dark) and checks:
 *   - the result parses as a CardConfig;
 *   - every text pair the engine paints passes WCAG after the legibility guard;
 *   - the rule assistant turns sample sentences into valid recipes.
 * Exits 1 on any failure.
 */
import { cardConfig } from "@/engine/schema";
import { directions, namedColours, occasions } from "@/editor/catalog";
import { composeCard, starterRecipe, type PaletteChoice, type Recipe } from "@/editor/recipe";
import { recipeFromSentence } from "@/editor/intent";

const failures: string[] = [];
let count = 0;

function check(label: string, r: Recipe) {
  count++;
  try {
    const { config, report } = composeCard(r);
    const ok = cardConfig.safeParse(config);
    if (!ok.success) failures.push(`${label}: schema ${ok.error.issues[0]?.path.join(".")} ${ok.error.issues[0]?.message}`);
    if (report.failing.length) failures.push(`${label}: contrast ${report.failing.slice(0, 3).join("; ")}`);
  } catch (err) {
    failures.push(`${label}: threw ${(err as Error).message}`);
  }
}

const palettes: PaletteChoice[] = [
  { kind: "base" },
  ...directions.map((d) => ({ kind: "house" as const, slug: d.slug })),
  ...Object.values(namedColours).flatMap((color) => [
    { kind: "custom" as const, color, mode: "light" as const },
    { kind: "custom" as const, color, mode: "dark" as const },
  ]),
];

for (const o of occasions) {
  const start = starterRecipe(o.id, new Date("2027-01-01T12:00:00"));
  for (const d of directions) {
    for (const p of palettes) {
      const label = `${o.id} × ${d.slug} × ${p.kind === "custom" ? `${p.color}/${p.mode}` : p.kind === "house" ? p.slug : "own"}`;
      check(label, { ...start, base: d.slug, palette: p });
    }
    check(`${o.id} × ${d.slug} × backdrop`, { ...start, base: d.slug, visual: "backdrop" });
    check(`${o.id} × ${d.slug} × fireworks`, { ...start, base: d.slug, visual: "fireworks" });
  }
}

const sentences = [
  "A calm navy and silver nikah for Amal and Hadi in Lahore on 15 October after Jumu'ah",
  "Mehndi for Sana & Bilal, 14 Nov 2027, Karachi, lots of yellow and fun",
  "Shaadi of Ayaan and Zara: mehndi 19 Nov, baraat 20 Nov, walima 21 Nov in Islamabad, royal maroon and gold",
  "birthday party for Daniya turning 30 on 17/07/2027, neon and bold",
  "aqiqah for our son Musa on 8 August in Hyderabad, soft blue",
  "grand opening of our new showroom for Northbeam Builders on 2027-03-06 at 5 pm, modern",
  "25th anniversary dinner for Nadia and Kamran, elegant, emerald",
  "dholki",
];
for (const s of sentences) {
  const { recipe } = recipeFromSentence(s, new Date("2027-01-01T12:00:00"));
  check(`sentence "${s.slice(0, 40)}…"`, recipe);
}

console.log(`${count} compositions checked.`);
if (failures.length) {
  console.log(`\n${failures.length} failures:`);
  for (const f of failures.slice(0, 60)) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log("All pass: schema valid and WCAG contrast met for every combination.");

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
import { cardConfigs } from "@/cards";
import { applyAll } from "@/editor/actions";
import { mediaLibrary } from "@/editor/media";
import { composeCard, recipeFromCard, starterRecipe, type PaletteChoice, type Recipe } from "@/editor/recipe";
import { respondWithRules } from "@/editor/assistant/rules";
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
  // Two colours ("maroon and gold"): every colour with a gold, silver, white and black accent.
  ...Object.values(namedColours).flatMap((color) =>
    ["#B08A3E", "#AEB7C2", "#FFFFFF", "#111111"].flatMap((accent) => [
      { kind: "custom" as const, color, mode: "light" as const, accent },
      { kind: "custom" as const, color, mode: "dark" as const, accent },
    ]),
  ),
];

for (const o of occasions) {
  const start = starterRecipe(o.id, new Date("2027-01-01T12:00:00"));
  for (const d of directions) {
    for (const p of palettes) {
      const label = `${o.id} × ${d.slug} × ${p.kind === "custom" ? `${p.color}/${p.mode}${p.accent ? `+${p.accent}` : ""}` : p.kind === "house" ? p.slug : "own"}`;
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

// Every gallery card opens in the editor exactly as designed, and everything stays editable.
for (const slug of Object.keys(cardConfigs)) {
  const r = recipeFromCard(slug);
  if (!r) {
    failures.push(`${slug}: could not open as designed`);
    continue;
  }
  const { config } = composeCard(r);
  const want = structuredClone(cardConfigs[slug]);
  const got = structuredClone(config);
  // Composing adds an Urdu month where a card has none; nothing else may differ.
  want.monthYear = got.monthYear;
  if (JSON.stringify(want) !== JSON.stringify(got)) failures.push(`${slug}: opening as designed changed the card`);
  count++;
  const edited = applyAll(r, [
    { type: "setTextAt", path: "entrance.tapLabel", value: { en: "Tap to open", ur: "کھولنے کے لیے چھوئیں" } },
    { type: "setColourAt", path: "look.colors.gold", color: "#1F6F5C" },
    { type: "setLayout", order: ["events", "countdown", "farewell", "scratch", "blessing"], schedules: "together" },
    { type: "setMedia", slot: "opening", media: { kind: "library", id: mediaLibrary[0].id } },
    { type: "setMedia", slot: 0, media: { kind: "upload", id: "abc123-test", name: "photo.jpg", type: "image" } },
  ]).recipe;
  check(`${slug} × every-detail edits`, edited);
  const c2 = composeCard(edited).config;
  if (c2.entrance.tapLabel.en !== "Tap to open" || c2.layout.schedules !== "together" || c2.media.opening?.video !== mediaLibrary[0].video || !c2.events[0].look.backdrop.includes("/uploads/abc123-test"))
    failures.push(`${slug}: an exact edit didn't reach the card`);
}

// Assistant regressions found in browser testing (2026-12-11).
{
  const today = new Date("2027-01-01T12:00:00");
  const nikah = recipeFromSentence("A calm navy and silver nikah for Amal and Hadi in Lahore on 16 October 2027 at 4 pm, at Pearl Garden Hall", today).recipe;
  if (nikah.events[0].venue !== "Pearl Garden Hall") failures.push(`venue from a sentence: got "${nikah.events[0].venue}"`);
  const bday = recipeFromSentence("Birthday party for Daniya turning 30 on 17 July 2027, rooftop at Skyline Terrace, Karachi", today).recipe;
  if (bday.events[0].venue !== "Skyline Terrace" || !/30th birthday/.test(bday.host.subline?.en ?? "")) failures.push("birthday venue or age missing");
  const rm = recipeFromCard("rang-mahal")!;
  const moved = respondWithRules("move the mehndi to 12 November 2027", rm);
  if (moved.replace || !moved.actions.some((x) => x.type === "setEvent")) failures.push("an edit request rebuilt the card");
  const head = respondWithRules("make the headline: Two hearts, one promise", rm);
  if (!head.actions.some((x) => x.type === "setText" && x.field === "headline")) failures.push("headline request not understood");
  const tone = respondWithRules("change the message to more formal", rm);
  if (!tone.actions.some((x) => x.type === "setTone")) failures.push("tone request taken as exact text");
}

console.log(`${count} compositions checked.`);
if (failures.length) {
  console.log(`\n${failures.length} failures:`);
  for (const f of failures.slice(0, 60)) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log("All pass: schema valid and WCAG contrast met for every combination.");

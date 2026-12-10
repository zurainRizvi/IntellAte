/**
 * Card config gate. Run:
 *   ~/.intellate-tools/node_modules/.bin/tsx --tsconfig tsconfig.json scripts/media/check-cards.ts
 *
 * For every config in src/cards:
 *   1. parse     — the config round-trips through the zod schema;
 *   2. media     — every referenced file exists under public/;
 *   3. unique    — no media file (by path or by sha1 of its bytes) is used by two cards,
 *                  no code scene and no display face is shared between cards;
 *   4. contrast  — WCAG ratio for every text/background pair the Noor engine paints
 *                  (src/engine/noor/legibility.ts → renderedPairs). Body text needs
 *                  4.5:1, display text (≥24px) 3:1. Gradients are tested at their
 *                  worst stop, translucent colours composited over the surface the
 *                  engine puts beneath them; the table notes which.
 * Exits 1 when anything fails.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { cardConfig, type CardConfig } from "@/engine/schema";
import { minRatio, renderedPairs, type ContrastPair } from "@/engine/noor/legibility";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const MEDIA_EXT = /\.(mp4|webm|mov|m4v|jpe?g|png|webp|avif|gif|svg|mp3|m4a|ogg|wav|aac)(\?.*)?$/i;

type Finding = { card: string; check: string; detail: string };

/** Every media path a config references: plain string fields and url(...) inside CSS values. */
function mediaRefs(value: unknown, at = "", out: { path: string; at: string }[] = []): { path: string; at: string }[] {
  if (typeof value === "string") {
    for (const m of value.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) out.push({ path: m[1], at });
    if (value.startsWith("/") && MEDIA_EXT.test(value)) out.push({ path: value, at });
  } else if (Array.isArray(value)) value.forEach((v, i) => mediaRefs(v, `${at}[${i}]`, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) mediaRefs(v, at ? `${at}.${k}` : k, out);
  return out;
}

const clean = (p: string) => p.split("?")[0];

function sha1(file: string): string {
  return createHash("sha1").update(readFileSync(file)).digest("hex");
}

async function main() {
  let configs: Record<string, CardConfig>;
  try {
    ({ cardConfigs: configs } = await import("@/cards"));
  } catch (err) {
    console.error("✗ src/cards failed to load (a config does not parse):\n", err);
    process.exit(1);
  }

  const slugs = Object.keys(configs);
  const findings: Finding[] = [];
  const notes: string[] = [];
  const contrastByCard = new Map<string, ContrastPair[]>();

  // 1. parse
  for (const slug of slugs) {
    const res = cardConfig.safeParse(configs[slug]);
    if (!res.success) findings.push({ card: slug, check: "parse", detail: res.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
  }

  // 2. media exists + 3. uniqueness
  const byPath = new Map<string, Set<string>>();
  const byHash = new Map<string, { cards: Set<string>; files: Set<string> }>();
  for (const slug of slugs) {
    const refs = mediaRefs(configs[slug]);
    const seen = new Set<string>();
    for (const ref of refs) {
      const rel = clean(ref.path);
      if (seen.has(rel)) continue;
      seen.add(rel);
      const abs = path.join(PUBLIC, rel);
      if (!existsSync(abs) || !statSync(abs).isFile()) {
        findings.push({ card: slug, check: "media", detail: `missing ${rel} (${ref.at})` });
        continue;
      }
      if (!byPath.has(rel)) byPath.set(rel, new Set());
      byPath.get(rel)!.add(slug);
      const h = sha1(abs);
      if (!byHash.has(h)) byHash.set(h, { cards: new Set(), files: new Set() });
      byHash.get(h)!.cards.add(slug);
      byHash.get(h)!.files.add(rel);
    }
  }
  for (const [rel, cards] of byPath) {
    if (cards.size > 1) for (const c of cards) findings.push({ card: c, check: "unique", detail: `path ${rel} also used by ${[...cards].filter((x) => x !== c).join(", ")}` });
  }
  for (const { cards, files } of byHash.values()) {
    if (cards.size > 1 && files.size > 1) {
      for (const c of cards)
        findings.push({ card: c, check: "unique", detail: `identical bytes in ${[...files].join(" = ")} (shared with ${[...cards].filter((x) => x !== c).join(", ")})` });
    }
  }
  const sceneUsers = new Map<string, string[]>();
  const faceUsers = new Map<string, string[]>();
  for (const slug of slugs) {
    const look = configs[slug].look;
    if (look.scene !== "video") sceneUsers.set(look.scene, [...(sceneUsers.get(look.scene) ?? []), slug]);
    const face = look.fonts.display.trim().toLowerCase();
    faceUsers.set(face, [...(faceUsers.get(face) ?? []), slug]);
  }
  for (const [scene, users] of sceneUsers)
    if (users.length > 1) for (const c of users) findings.push({ card: c, check: "unique", detail: `scene "${scene}" also used by ${users.filter((x) => x !== c).join(", ")}` });
  for (const [face, users] of faceUsers)
    if (users.length > 1) for (const c of users) findings.push({ card: c, check: "unique", detail: `display face "${face}" also used by ${users.filter((x) => x !== c).join(", ")}` });

  // 4. contrast
  for (const slug of slugs) {
    const pairs = renderedPairs(configs[slug]);
    contrastByCard.set(slug, pairs);
    for (const p of pairs) {
      if (p.ratio < minRatio(p.role)) {
        findings.push({
          card: slug,
          check: "contrast",
          detail: `${p.section} › ${p.label}: ${p.ratio.toFixed(2)}:1 < ${minRatio(p.role)} (${p.fg} on ${p.tested}${p.note ? `; ${p.note}` : ""})`,
        });
      }
    }
  }
  notes.push(
    "Contrast method: gradients are tested at their worst colour stop; rgba/color-mix colours are composited over the solid surface the engine paints beneath them (page, event stage, cardSolid).",
    "Opening invite over video is tested as overlay ink on the card's scrim tint at the combined scrim opacity over pure white footage (worst case).",
    "Hero panel is tested as creamGlass over cardSolid@72% over pageDeep (the footage behind is also dimmed by the scrim).",
  );

  // Report
  const checks = ["parse", "media", "unique", "contrast"] as const;
  const count = (slug: string, check: string) => findings.filter((f) => f.card === slug && f.check === check).length;
  const pad = (s: string, n: number) => s.padEnd(n);
  const w = Math.max(...slugs.map((s) => s.length), 4) + 2;
  console.log(`\n${pad("card", w)}${checks.map((c) => pad(c, 10)).join("")}worst contrast`);
  console.log("-".repeat(w + 10 * checks.length + 28));
  for (const slug of slugs) {
    const pairs = contrastByCard.get(slug) ?? [];
    const worst = pairs.reduce<ContrastPair | null>((a, p) => (!a || p.ratio / minRatio(p.role) < a.ratio / minRatio(a.role) ? p : a), null);
    const cells = checks.map((c) => pad(count(slug, c) ? `✗ ${count(slug, c)}` : "✓", 10)).join("");
    console.log(`${pad(slug, w)}${cells}${worst ? `${worst.ratio.toFixed(2)} (${worst.section} › ${worst.label})` : ""}`);
  }

  if (findings.length) {
    console.log("\nFailures:");
    for (const slug of slugs) {
      const mine = findings.filter((f) => f.card === slug);
      if (!mine.length) continue;
      console.log(`\n  ${slug}`);
      for (const f of mine) console.log(`    [${f.check}] ${f.detail}`);
    }
  }
  console.log(`\nNotes:\n${notes.map((n) => `  · ${n}`).join("\n")}`);
  const failing = new Set(findings.map((f) => f.card));
  console.log(`\n${slugs.length - failing.size}/${slugs.length} cards pass all checks.`);
  process.exit(findings.length ? 1 : 0);
}

void main();

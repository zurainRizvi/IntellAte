import type { TierSlug } from "@/content/schema";
import { directionBySlug } from "./catalog";
import { defaultVisual, type Recipe } from "./recipe";

/**
 * Internal guide for the owner's quote (never shown to visitors: custom designs
 * are quote only). Mirrors the tier copy in src/content/data.ts.
 */
export function estimateTier(r: Recipe): { tier: TierSlug; reasons: string[] } {
  const rank: TierSlug[] = ["essential", "classic", "signature", "premium"];
  let tier = 0;
  const reasons: string[] = [];
  const bump = (to: number, why: string) => {
    reasons.push(why);
    tier = Math.max(tier, to);
  };
  const visual = r.visual ?? defaultVisual(r.base);
  if (visual === "film" && directionBySlug(r.base)?.footage) bump(1, "filmed look (new film needed)");
  if (r.sections.scratch) bump(1, "scratch-to-reveal");
  if (r.sections.blessing && ["wedding", "nikah", "aqiqah"].includes(r.occasion)) bump(1, "blessing page");
  if (r.events.length === 2) bump(2, "two events");
  if (r.events.length >= 3) bump(3, `${r.events.length} events`);
  if (r.entrance) bump(2, "custom entrance gesture");
  if (r.palette.kind !== "base" || r.fonts) reasons.push("custom palette/fonts (designed in the editor)");
  if (r.wishes.length) reasons.push(`${r.wishes.length} wish${r.wishes.length > 1 ? "es" : ""} for the studio`);
  return { tier: rank[tier], reasons };
}

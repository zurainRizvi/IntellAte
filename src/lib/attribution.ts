import { cookies } from "next/headers";
import { z } from "zod";

/**
 * Where a visitor came from: the UTM tags (and Meta click id) of the link that
 * brought them, saved in a first-party cookie by <AttributionCapture>. Every
 * request sent to the owner's inbox carries it, so each order can be traced
 * back to the post or ad that produced it.
 */
export const ATTRIBUTION_COOKIE = "ia_src";

const tag = z.string().max(120).regex(/^[\w .:/@+-]*$/);
const attribution = z.object({
  source: tag.optional(),
  medium: tag.optional(),
  campaign: tag.optional(),
  content: tag.optional(),
  term: tag.optional(),
  fbclid: z.string().max(300).regex(/^[\w-]*$/).optional(),
  landing: z.string().max(200).optional(),
  at: z.string().max(40).optional(),
});
export type Attribution = z.infer<typeof attribution>;

export async function readAttribution(): Promise<Attribution | null> {
  try {
    const raw = (await cookies()).get(ATTRIBUTION_COOKIE)?.value;
    if (!raw) return null;
    const parsed = attribution.safeParse(JSON.parse(decodeURIComponent(raw)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** One readable line for the owner's email and Sheet. */
export function attributionLine(a: Attribution | null): string {
  if (!a) return "Came from: direct / unknown";
  const parts = [a.source, a.medium, a.campaign, a.content].filter(Boolean).join(" / ");
  return `Came from: ${parts || (a.fbclid ? "Meta (Facebook/Instagram) link" : "unknown")}${a.landing ? ` (landed on ${a.landing})` : ""}`;
}

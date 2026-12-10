// Same faces the original card shipped with, so weights/italics render identically.
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700-italic.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import {
  Cinzel,
  Gilda_Display,
  Great_Vibes,
  Italiana,
  Jost,
  Lora,
  Marcellus,
  Mulish,
  Noto_Nastaliq_Urdu,
  Playfair_Display,
} from "next/font/google";

/*
 * Font registry. Config fonts are plain names ("Cinzel", "DM Sans"); the
 * engine maps them to CSS stacks. next/font only declares @font-face rules and
 * CSS variables here; a file is downloaded only when a card actually uses it,
 * so nothing is preloaded.
 */

const cinzel = Cinzel({ subsets: ["latin"], variable: "--nf-cinzel", preload: false, display: "swap" });
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", variable: "--nf-marcellus", preload: false, display: "swap" });
const greatVibes = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--nf-great-vibes", preload: false, display: "swap" });
const italiana = Italiana({ subsets: ["latin"], weight: "400", variable: "--nf-italiana", preload: false, display: "swap" });
const gilda = Gilda_Display({ subsets: ["latin"], weight: "400", variable: "--nf-gilda", preload: false, display: "swap" });
const jost = Jost({ subsets: ["latin"], variable: "--nf-jost", preload: false, display: "swap" });
const mulish = Mulish({ subsets: ["latin"], variable: "--nf-mulish", preload: false, display: "swap" });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--nf-nastaliq", preload: false, display: "swap" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--nf-playfair",
  preload: false,
  display: "swap",
});
const lora = Lora({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-lora", preload: false, display: "swap" });

/** Class names that declare every --nf-* variable. Put on the card root. */
export const fontVariableClasses = [cinzel, marcellus, greatVibes, italiana, gilda, jost, mulish, nastaliq, playfair, lora]
  .map((f) => f.variable)
  .join(" ");

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Config font name → CSS font-family stack. Keys are lower-cased names. */
export const fontRegistry: Record<string, string> = {
  "cormorant garamond": `'Cormorant Garamond', ${SERIF}`,
  "dm sans": `'DM Sans', ${SANS}`,
  amiri: `'Amiri', ${SERIF}`,
  cinzel: `var(--nf-cinzel), ${SERIF}`,
  marcellus: `var(--nf-marcellus), ${SERIF}`,
  "great vibes": `var(--nf-great-vibes), 'Cormorant Garamond', cursive`,
  italiana: `var(--nf-italiana), ${SERIF}`,
  "gilda display": `var(--nf-gilda), ${SERIF}`,
  jost: `var(--nf-jost), ${SANS}`,
  mulish: `var(--nf-mulish), ${SANS}`,
  "noto nastaliq urdu": `var(--nf-nastaliq), 'Amiri', ${SERIF}`,
  "playfair display": `var(--nf-playfair), ${SERIF}`,
  lora: `var(--nf-lora), ${SERIF}`,
};

export const fontNames = Object.keys(fontRegistry);

export type FontRole = "display" | "body" | "rtl";

const FALLBACK: Record<FontRole, string> = {
  display: fontRegistry["cormorant garamond"],
  body: fontRegistry["dm sans"],
  rtl: fontRegistry.amiri,
};

/** Resolve a config font name; unknown names fall back to Cormorant / DM Sans / Amiri. */
export function fontStack(name: string | undefined, role: FontRole): string {
  if (!name) return FALLBACK[role];
  return fontRegistry[name.trim().toLowerCase()] ?? FALLBACK[role];
}

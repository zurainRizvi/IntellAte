// Same faces the original card shipped with, so weights/italics render identically.
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700-italic.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import {
  Abril_Fatface,
  Archivo,
  Archivo_Black,
  Bodoni_Moda,
  Bricolage_Grotesque,
  Cinzel,
  DM_Serif_Display,
  Fraunces,
  Fredoka,
  Gilda_Display,
  Great_Vibes,
  Italiana,
  Josefin_Sans,
  Jost,
  Lora,
  Manrope,
  Marcellus,
  Mulish,
  Noto_Nastaliq_Urdu,
  Nunito,
  Pinyon_Script,
  Playfair_Display,
  Poiret_One,
  Space_Grotesk,
  Syne,
  Unbounded,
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

// Round-2 display/body faces (docs/design-brief.md). Variable fonts take no weight list.
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-fraunces", preload: false, display: "swap" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--nf-bricolage", preload: false, display: "swap" });
const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--nf-dm-serif",
  preload: false,
  display: "swap",
});
const bodoni = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-bodoni", preload: false, display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--nf-manrope", preload: false, display: "swap" });
const abril = Abril_Fatface({ subsets: ["latin"], weight: "400", variable: "--nf-abril", preload: false, display: "swap" });
const pinyon = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--nf-pinyon", preload: false, display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--nf-fredoka", preload: false, display: "swap" });
const nunito = Nunito({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-nunito", preload: false, display: "swap" });
const unbounded = Unbounded({ subsets: ["latin"], variable: "--nf-unbounded", preload: false, display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--nf-space-grotesk", preload: false, display: "swap" });
const syne = Syne({ subsets: ["latin"], variable: "--nf-syne", preload: false, display: "swap" });
const archivoBlack = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--nf-archivo-black", preload: false, display: "swap" });
const archivo = Archivo({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-archivo", preload: false, display: "swap" });
const poiret = Poiret_One({ subsets: ["latin"], weight: "400", variable: "--nf-poiret", preload: false, display: "swap" });
const josefin = Josefin_Sans({ subsets: ["latin"], style: ["normal", "italic"], variable: "--nf-josefin", preload: false, display: "swap" });

/** Class names that declare every --nf-* variable. Put on the card root. */
export const fontVariableClasses = [
  cinzel,
  marcellus,
  greatVibes,
  italiana,
  gilda,
  jost,
  mulish,
  nastaliq,
  playfair,
  lora,
  fraunces,
  bricolage,
  dmSerif,
  bodoni,
  manrope,
  abril,
  pinyon,
  fredoka,
  nunito,
  unbounded,
  spaceGrotesk,
  syne,
  archivoBlack,
  archivo,
  poiret,
  josefin,
]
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
  fraunces: `var(--nf-fraunces), ${SERIF}`,
  "bricolage grotesque": `var(--nf-bricolage), ${SANS}`,
  "dm serif display": `var(--nf-dm-serif), ${SERIF}`,
  "bodoni moda": `var(--nf-bodoni), 'Didot', ${SERIF}`,
  manrope: `var(--nf-manrope), ${SANS}`,
  "abril fatface": `var(--nf-abril), ${SERIF}`,
  "pinyon script": `var(--nf-pinyon), 'Cormorant Garamond', cursive`,
  fredoka: `var(--nf-fredoka), ${SANS}`,
  nunito: `var(--nf-nunito), ${SANS}`,
  unbounded: `var(--nf-unbounded), ${SANS}`,
  "space grotesk": `var(--nf-space-grotesk), ${SANS}`,
  syne: `var(--nf-syne), ${SANS}`,
  "archivo black": `var(--nf-archivo-black), ${SANS}`,
  archivo: `var(--nf-archivo), ${SANS}`,
  "poiret one": `var(--nf-poiret), ${SANS}`,
  "josefin sans": `var(--nf-josefin), ${SANS}`,
};

/** Script faces read poorly in caps and tracking; the engine sets them in sentence case. */
export const scriptFaces = new Set(["great vibes", "pinyon script"]);

/** Display faces that ship a true italic (others render upright accents). */
export const italicFaces = new Set([
  "cormorant garamond",
  "playfair display",
  "lora",
  "fraunces",
  "dm serif display",
  "bodoni moda",
  "nunito",
  "archivo",
  "josefin sans",
]);

/** Faces that only ship one weight: never ask the browser to fake bold. */
export const singleWeightFaces = new Set([
  "great vibes",
  "pinyon script",
  "italiana",
  "gilda display",
  "marcellus",
  "dm serif display",
  "abril fatface",
  "archivo black",
  "poiret one",
]);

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

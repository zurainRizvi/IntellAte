import { z } from "zod";

export const publicationStatus = z.enum(["draft", "approved", "published"]);
export type PublicationStatus = z.infer<typeof publicationStatus>;

/** Every record carries its provenance so unverified claims never ship silently. */
export const recordMeta = z.object({
  status: publicationStatus,
  evidenceRef: z.string().min(1),
  lastVerified: z.iso.date().nullable(),
  displayPermission: z.enum(["pending", "granted", "denied"]),
});

export const profileSchema = z.object({
  meta: recordMeta,
  brand: z.string().min(1),
  tagline: z.string().min(1),
  headline: z.string().min(1),
  supporting: z.string().min(1),
  promise: z.string().min(1),
  /** Public social profiles, shown in the footer and as search "sameAs" links. */
  social: z.object({ instagram: z.url().optional(), facebook: z.url().optional() }).default({}),
});
export type Profile = z.infer<typeof profileSchema>;

/* ------------------------------------------------------------ Catalogue */

export const categorySlug = z.enum(["wedding", "life-events", "cinematic", "business", "websites"]);
export type CategorySlug = z.infer<typeof categorySlug>;

export const categorySchema = z.object({
  slug: categorySlug,
  title: z.string(),
  blurb: z.string(),
});
export type Category = z.infer<typeof categorySchema>;

export const occasionSlug = z.enum([
  "wedding",
  "nikah",
  "dholki",
  "engagement",
  "aqiqah",
  "birthday",
  "anniversary",
  "corporate",
  "website",
]);
export type OccasionSlug = z.infer<typeof occasionSlug>;

export const occasionSchema = z.object({
  meta: recordMeta,
  slug: occasionSlug,
  title: z.string().min(1),
  summary: z.string().min(1),
});
export type Occasion = z.infer<typeof occasionSchema>;

export const tierSlug = z.enum(["essential", "classic", "signature", "premium"]);
export type TierSlug = z.infer<typeof tierSlug>;

/** Prices are whole PKR. `launch` is what the buyer pays during the launch window. */
export const price = z.object({ regular: z.number().int().positive(), launch: z.number().int().positive() });
export type Price = z.infer<typeof price>;

export const designSchema = z.object({
  meta: recordMeta,
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  /** One-line tagline shown on tiles. */
  eyebrow: z.string().min(1),
  summary: z.string().min(1),
  category: categorySlug,
  occasions: z.array(occasionSlug).min(1),
  tier: tierSlug,
  /** Fixed price; omitted for quote-only work (websites). */
  price: price.optional(),
  /** Show "Quote on request" instead of a price. */
  quote: z.boolean().default(false),
  /**
   * How the live demo is rendered:
   * - `noor`: the IntellAte card engine, from a CardConfig in /src/cards.
   * - `external`: a separately deployed experience embedded by URL (cinematic 3D).
   * - `website`: a full website shown in laptop + phone mockups.
   */
  engine: z.enum(["noor", "external", "website"]),
  /** For external/website engines. Absent until the deployment exists. */
  liveUrl: z.url().optional(),
  /** Plain-language description of the entrance gesture, e.g. "Break the wax seal". */
  opens: z.string().min(1),
  eventLabels: z.array(z.string().min(1)).min(1),
  highlights: z.array(z.string().min(1)).min(1),
  /** Colours for code-drawn thumbnails and tile accents. */
  palette: z.object({ bg: z.string(), accent: z.string(), ink: z.string(), soft: z.string() }),
  /** Optional still for the tile (a poster frame). */
  poster: z.string().optional(),
  isNew: z.boolean().default(false),
  /** Appears one-by-one on the home galaxy scroll. */
  showcase: z.boolean().default(false),
  /** Rotates inside the hero phone. */
  heroPhone: z.boolean().default(false),
  /** Field ids from /src/engine/editable.ts that buyers may change. */
  editable: z.array(z.string()).default([]),
});
export type Design = z.infer<typeof designSchema>;
export type DesignInput = z.input<typeof designSchema>;

/* ------------------------------------------------------------- Packages */

export const tierSchema = z.object({
  slug: tierSlug,
  name: z.string(),
  promise: z.string(),
  price,
  includes: z.array(z.string()),
  /** Priced per project: shown as "Quote on request", never a number. */
  quote: z.boolean().default(false),
  popular: z.boolean().default(false),
});
export type Tier = z.infer<typeof tierSchema>;

export const faqSchema = z.object({ q: z.string(), a: z.string() });
export type Faq = z.infer<typeof faqSchema>;

export const contactSettingsSchema = z.object({
  meta: recordMeta,
  email: z.email().nullable(),
  whatsapp: z
    .string()
    .regex(/^[0-9]+$/)
    .nullable(),
  pendingMessage: z.string().min(1),
});
export type ContactSettings = z.infer<typeof contactSettingsSchema>;

export const navItemSchema = z.object({
  label: z.string().min(1),
  href: z.string().regex(/^(\/|#)/, "Internal links only"),
});
export type NavItem = z.infer<typeof navItemSchema>;

/* ---------------------------------------------------------------- Orders */

export const orderRequestSchema = z.object({
  source: z.enum(["design", "custom"]),
  designSlug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  tier: tierSlug.optional(),
  edition: z.enum(["template", "personalised"]).default("template"),
  occasion: occasionSlug,
  eventCount: z.coerce.number().int().min(1).max(12),
  names: z.string().min(1).max(200),
  eventDate: z.string().min(1).max(80),
  style: z.string().max(200).default(""),
  colors: z.string().max(200).default(""),
  notes: z.string().max(4000).optional(),
  /** JSON of the buyer's edited CardConfig fields (from the live editor form). */
  cardDraft: z.string().max(20000).optional(),
  contactName: z.string().min(1).max(120),
  contactEmail: z.email(),
  contactPhone: z.string().min(5).max(40),
  preferredChannel: z.enum(["whatsapp", "email"]),
});
export type OrderRequest = z.infer<typeof orderRequestSchema>;

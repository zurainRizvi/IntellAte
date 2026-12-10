import { z } from "zod";
import { categories, comparison, contactSettings, designs, faqs, launchEnds, navigation, occasions, profile, steps, tiers } from "./data";
import {
  contactSettingsSchema,
  designSchema,
  navItemSchema,
  occasionSchema,
  occasionSlug,
  profileSchema,
  tierSchema,
  type CategorySlug,
  type Design,
  type TierSlug,
  type Occasion,
  type OccasionSlug,
  type PublicationStatus,
} from "./schema";

const envSchema = z.object({
  SHOW_DRAFT_CONTENT: z.enum(["true", "false"]).optional(),
  CONTACT_EMAIL: z.email().optional(),
  CONTACT_WHATSAPP: z
    .string()
    .regex(/^[0-9]+$/)
    .optional(),
});

const env = envSchema.parse({
  SHOW_DRAFT_CONTENT: process.env.SHOW_DRAFT_CONTENT || undefined,
  CONTACT_EMAIL: process.env.CONTACT_EMAIL || undefined,
  CONTACT_WHATSAPP: process.env.CONTACT_WHATSAPP || undefined,
});

/**
 * Drafts are visible in development and in explicit review builds only.
 * Filtering happens on the server, so excluded records never reach the browser payload.
 */
export const showDrafts =
  env.SHOW_DRAFT_CONTENT === undefined
    ? process.env.NODE_ENV !== "production"
    : env.SHOW_DRAFT_CONTENT === "true";

const isVisible = (status: PublicationStatus) => status === "published" || showDrafts;

export function getProfile() {
  return profileSchema.parse(profile);
}

export function getNavigation() {
  return z.array(navItemSchema).parse(navigation);
}

export function getOccasions(): Occasion[] {
  return z
    .array(occasionSchema)
    .parse(occasions)
    .filter((o) => isVisible(o.meta.status));
}

export function getOccasion(slug: string): Occasion | undefined {
  const parsed = occasionSlug.safeParse(slug);
  if (!parsed.success) return undefined;
  return getOccasions().find((o) => o.slug === parsed.data);
}

export function getVisibleDesigns(filters?: {
  category?: CategorySlug;
  occasion?: OccasionSlug;
  tier?: TierSlug;
  showcase?: boolean;
  heroPhone?: boolean;
}): Design[] {
  return z
    .array(designSchema)
    .parse(designs)
    .filter((d) => isVisible(d.meta.status))
    .filter((d) => (filters?.category ? d.category === filters.category : true))
    .filter((d) => (filters?.occasion ? d.occasions.includes(filters.occasion) : true))
    .filter((d) => (filters?.tier ? d.tier === filters.tier : true))
    .filter((d) => (filters?.showcase === undefined ? true : d.showcase === filters.showcase))
    .filter((d) => (filters?.heroPhone === undefined ? true : d.heroPhone === filters.heroPhone));
}

export function getDesign(slug: string): Design | undefined {
  return getVisibleDesigns().find((d) => d.slug === slug);
}

/** Categories that have at least one visible design. */
export function getCategories() {
  const visible = new Set(getVisibleDesigns().map((d) => d.category));
  return categories.filter((c) => visible.has(c.slug));
}

export function getTiers() {
  return z.array(tierSchema).parse(tiers);
}

export const getLaunchEnds = () => launchEnds;
export const getFaqs = () => faqs;
export const getSteps = () => steps;
export const getComparison = () => comparison;

export function getContactSettings() {
  const settings = contactSettingsSchema.parse(contactSettings);
  return {
    ...settings,
    email: env.CONTACT_EMAIL ?? settings.email,
    whatsapp: env.CONTACT_WHATSAPP ?? settings.whatsapp,
  };
}

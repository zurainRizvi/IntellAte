/**
 * Editable-field registry: the contract between a design and the order form
 * today, and the full card editor later. Each field names a path into
 * CardConfig; a design lists which fields its buyers may change.
 *
 * Paths use dot notation; `events.*` means "for each event".
 */
export type EditableFieldType = "text" | "longtext" | "date" | "time" | "datetime" | "color" | "select" | "toggle" | "number";

export type EditableField = {
  id: string;
  label: string;
  group: "people" | "wording" | "events" | "look" | "experience" | "rsvp";
  path: string;
  type: EditableFieldType;
  /** For `select`. */
  options?: { value: string; label: string }[];
  /** Hint shown under the input. */
  help?: string;
  /** Lowest tier that may change this field (template designs stay faithful to their art direction). */
  minTier: "essential" | "classic" | "signature" | "premium";
  bilingual?: boolean;
};

export const editableFields: Record<string, EditableField> = {
  primaryName: { id: "primaryName", label: "First name shown", group: "people", path: "people.primary", type: "text", minTier: "essential", bilingual: true },
  secondaryName: { id: "secondaryName", label: "Second name shown", group: "people", path: "people.secondary", type: "text", minTier: "essential", bilingual: true },
  initials: { id: "initials", label: "Monogram", group: "people", path: "people.initials", type: "text", minTier: "essential", help: "Up to 4 letters" },
  hostLine: { id: "hostLine", label: "Who is inviting", group: "wording", path: "host.line", type: "text", minTier: "essential", bilingual: true },
  hostSubline: { id: "hostSubline", label: "Invitation line", group: "wording", path: "host.subline", type: "longtext", minTier: "essential", bilingual: true },
  headline: { id: "headline", label: "Headline", group: "wording", path: "headline", type: "text", minTier: "essential", bilingual: true },
  wording: { id: "wording", label: "Main message", group: "wording", path: "wording.body", type: "longtext", minTier: "essential", bilingual: true },
  countdown: { id: "countdown", label: "Countdown to", group: "events", path: "countdownTarget", type: "datetime", minTier: "essential" },
  eventDate: { id: "eventDate", label: "Date", group: "events", path: "events.*.date", type: "date", minTier: "essential" },
  eventTime: { id: "eventTime", label: "Time", group: "events", path: "events.*.time", type: "text", minTier: "essential" },
  eventVenue: { id: "eventVenue", label: "Venue", group: "events", path: "events.*.venue", type: "text", minTier: "essential" },
  eventAddress: { id: "eventAddress", label: "Hall / address line", group: "events", path: "events.*.address", type: "text", minTier: "essential" },
  eventCity: { id: "eventCity", label: "City", group: "events", path: "events.*.city", type: "text", minTier: "essential" },
  eventMap: { id: "eventMap", label: "Google Maps search", group: "events", path: "events.*.mapQuery", type: "text", minTier: "essential", help: "Venue name + city is enough" },
  eventDress: { id: "eventDress", label: "Dress code", group: "events", path: "events.*.dressCode", type: "text", minTier: "essential", bilingual: true },
  eventSchedule: { id: "eventSchedule", label: "Schedule", group: "events", path: "events.*.schedule", type: "longtext", minTier: "classic" },
  accent: { id: "accent", label: "Accent colour", group: "look", path: "look.colors.gold", type: "color", minTier: "classic" },
  motif: {
    id: "motif",
    label: "Ambient motif",
    group: "look",
    path: "look.motif",
    type: "select",
    minTier: "classic",
    options: ["petals", "birds", "lanterns", "stars", "confetti", "leaves", "fireflies", "none"].map((v) => ({ value: v, label: v })),
  },
  entrance: {
    id: "entrance",
    label: "How it opens",
    group: "experience",
    path: "entrance.kind",
    type: "select",
    minTier: "signature",
    options: ["curtain", "seal", "jharoka", "ribbon", "scroll", "lantern", "petals", "gate", "starfield"].map((v) => ({ value: v, label: v })),
  },
  music: { id: "music", label: "Background music", group: "experience", path: "media.music", type: "toggle", minTier: "essential" },
  bilingual: { id: "bilingual", label: "English & Urdu switch", group: "experience", path: "locale.bilingual", type: "toggle", minTier: "essential" },
  scratch: { id: "scratch", label: "Scratch-to-reveal date", group: "experience", path: "sections.scratch", type: "toggle", minTier: "essential" },
  blessing: { id: "blessing", label: "Bismillah & verse page", group: "experience", path: "sections.blessing", type: "toggle", minTier: "essential" },
  rsvpDeadline: { id: "rsvpDeadline", label: "Reply by", group: "rsvp", path: "rsvp.deadline", type: "date", minTier: "essential" },
  maxGuests: { id: "maxGuests", label: "Max guests per reply", group: "rsvp", path: "rsvp.maxGuests", type: "number", minTier: "essential" },
  shareMessage: { id: "shareMessage", label: "WhatsApp share text", group: "rsvp", path: "share.message", type: "longtext", minTier: "essential", bilingual: true },
};

export type EditableFieldId = keyof typeof editableFields;

/** The default set every engine-rendered design exposes. */
export const standardEditable: EditableFieldId[] = [
  "primaryName",
  "secondaryName",
  "initials",
  "hostLine",
  "hostSubline",
  "headline",
  "wording",
  "countdown",
  "eventDate",
  "eventTime",
  "eventVenue",
  "eventAddress",
  "eventCity",
  "eventMap",
  "eventDress",
  "eventSchedule",
  "accent",
  "motif",
  "entrance",
  "music",
  "bilingual",
  "scratch",
  "blessing",
  "rsvpDeadline",
  "maxGuests",
  "shareMessage",
];

/** Shared by the report form (client) and its API (server). */
export const PROBLEM_AREAS = {
  broken: { label: "Something's broken", hint: "A page, button or animation isn't working" },
  card: { label: "My card or the editor", hint: "Editing, preview, music or RSVP" },
  order: { label: "An order or request", hint: "Something I sent, or haven't heard back on" },
  price: { label: "A price or payment", hint: "An amount that looks wrong" },
  looks: { label: "Something looks wrong", hint: "Layout, text or pictures look off" },
  other: { label: "Something else", hint: "Anything we haven't listed" },
} as const;
export type ProblemArea = keyof typeof PROBLEM_AREAS;

export const SEVERITY = {
  fyi: { label: "Just letting you know", short: "Low" },
  annoying: { label: "It's getting in my way", short: "Medium" },
  blocked: { label: "I can't continue", short: "High" },
} as const;
export type Severity = keyof typeof SEVERITY;

export const MAX_SHOTS = 3;
export const MAX_SHOT_BYTES = 10 * 1024 * 1024;

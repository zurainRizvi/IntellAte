/** The time windows a visitor can ask the studio to call in (Pakistan time). Shared by the chat and the API. */
export const CALL_WINDOWS = {
  asap: { short: "Soonest", long: "As soon as possible" },
  morning: { short: "Morning", long: "Morning, 10 am – 1 pm" },
  afternoon: { short: "Afternoon", long: "Afternoon, 1 – 5 pm" },
  evening: { short: "Evening", long: "Evening, 5 – 9 pm" },
} as const;
export type CallWindow = keyof typeof CALL_WINDOWS;

import { z } from "zod";
import { CALL_WINDOWS } from "@/lib/ask/callback";
import { deliver, inboxConfigured } from "@/lib/inbox";
import { allow, clientKey } from "@/lib/rate-limit";
import { NONCE, remember, remembered } from "@/lib/support/once";

/**
 * A call request from Noor's chat. It goes to the owner's private inbox (Sheet
 * row + email) like every other request; the owner calls or WhatsApps the
 * visitor at the time they asked for. Nothing is booked automatically: the
 * studio confirms the time itself.
 */


const request = z.object({
  name: z.string().trim().min(1, "Please tell us your name").max(80),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[+\d\s()-]+$/, "Numbers only, please")
    .refine((p) => p.replace(/\D/g, "").length >= 10, "Please add a full WhatsApp or phone number"),
  channel: z.enum(["whatsapp", "call"]),
  /** YYYY-MM-DD in Pakistan time, or "asap". */
  day: z.union([z.literal("asap"), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  window: z.enum(["asap", "morning", "afternoon", "evening"]),
  topic: z.string().trim().max(300).default(""),
  /** The visitor's own recent questions, so the studio knows what they were asking. */
  context: z.array(z.string().max(300)).max(6).default([]),
  page: z.string().max(140).default(""),
  /** The browser's key for this request: a retry gets the same answer. */
  key: z.string().regex(NONCE).optional(),
  /** Honeypot: people never fill it. */
  company: z.string().max(500).optional(),
});

const dayLabel = (day: string) =>
  day === "asap"
    ? "As soon as possible"
    : new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "That didn't come through. Please try again." }, { status: 400 });
  }
  const parsed = request.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Please check the details." }, { status: 400 });
  const r = parsed.data;
  const again = remembered<Record<string, unknown>>(r.key && `call:${r.key}`);
  if (again) return Response.json(again);
  if (r.company) return Response.json({ ok: true, id: "IA-THANKS", when: "As soon as possible", how: "Phone call" });
  if (!allow(`callback:${clientKey(req.headers)}`, 3, 10)) {
    return Response.json({ ok: false, error: "You've sent a few requests already. The studio will be in touch soon." }, { status: 429 });
  }

  // Not in the past (Pakistan time), and not more than three weeks ahead.
  if (r.day !== "asap") {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
    const ahead = (Date.parse(`${r.day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000;
    if (!(ahead >= 0 && ahead <= 21)) return Response.json({ ok: false, error: "Please pick a day in the next three weeks." }, { status: 400 });
  }

  const id = `IA-${Date.now().toString(36).toUpperCase()}`;
  const when = r.day === "asap" || r.window === "asap" ? (r.day === "asap" ? "As soon as possible" : `${dayLabel(r.day)}, any time`) : `${dayLabel(r.day)}, ${CALL_WINDOWS[r.window].long.toLowerCase()} (Pakistan time)`;
  const how = r.channel === "whatsapp" ? "WhatsApp call or message" : "Phone call";
  const payload = {
    id,
    receivedAt: new Date().toISOString(),
    kind: "call",
    title: `Call request · ${r.name} · ${when}`,
    contact: { contactName: r.name, contactPhone: r.phone, contactEmail: "", preferredChannel: r.channel, notes: r.topic },
    files: [],
    summary: [
      `When: ${when}`,
      `How: ${how}`,
      r.topic ? `About: ${r.topic}` : "",
      r.page ? `Asked from: ${r.page}` : "",
      ...r.context.filter((q) => q.trim() !== r.topic).map((q) => `They asked Noor: ${q}`),
    ].filter(Boolean),
  };

  const result = await deliver(id, payload);
  if (!result.delivered && !result.stored) {
    console.error(`[callback] ${id} not delivered${inboxConfigured() ? "" : ": REQUEST_INBOX_URL is not set"}`);
    return Response.json({ ok: false, error: "We couldn't send that just now. Please try again in a minute." }, { status: 502 });
  }
  const answer = { ok: true, id, when, how };
  remember(r.key && `call:${r.key}`, answer);
  return Response.json(answer);
}

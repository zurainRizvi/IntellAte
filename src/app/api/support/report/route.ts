import { z } from "zod";
import { deliver, inboxConfigured } from "@/lib/inbox";
import { allow, clientKey } from "@/lib/rate-limit";
import { MAX_SHOTS, MAX_SHOT_BYTES, PROBLEM_AREAS, SEVERITY, type ProblemArea, type Severity } from "@/lib/support/options";
import { NONCE, remember, remembered } from "@/lib/support/once";
import { uploadToken } from "@/lib/upload-token";

/**
 * "Report a problem", from Noor's chat or /report. It lands in the owner's
 * private inbox (Sheet row + email) like every other request, with the
 * technical details needed to reproduce it. Screenshots follow in pieces via
 * /api/create/upload, each allowed by a signed one-file grant.
 */
const text = (max: number) => z.string().trim().max(max).default("");

const report = z.object({
  area: z.enum(Object.keys(PROBLEM_AREAS) as [ProblemArea, ...ProblemArea[]], "Please pick what went wrong."),
  severity: z.enum(Object.keys(SEVERITY) as [Severity, ...Severity[]], "Please pick how much it's affecting you.").default("annoying"),
  details: z.string("Please tell us what happened.").trim().min(10, "Please tell us a little more about what happened (a sentence is enough).").max(2000, "That's a lot of detail! Please keep it under 2,000 characters."),
  where: text(200),
  name: text(80),
  reach: z
    .string()
    .trim()
    .max(120)
    .default("")
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (/^[+\d\s()-]+$/.test(v) && v.replace(/\D/g, "").length >= 10), "That doesn't look like an email or a full phone number."),
  shots: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]{6,40}$/),
        name: z.string().max(120),
        type: z.string().regex(/^image\/[a-z0-9.+-]+$/, "Screenshots must be pictures."),
        size: z.number().int().min(1).max(MAX_SHOT_BYTES, "Each screenshot can be up to 10 MB."),
      }),
    )
    .max(MAX_SHOTS, `Up to ${MAX_SHOTS} screenshots, please.`)
    .default([]),
  /** What the browser reports, so the studio can reproduce it. No personal data. */
  device: z
    .object({
      ua: text(300),
      screen: text(24),
      viewport: text(24),
      lang: text(24),
      tz: text(60),
      theme: text(12),
    })
    .partial()
    .default({}),
  context: z.array(z.string().max(300)).max(4).default([]),
  page: text(200),
  key: z.string().regex(NONCE).optional(),
  company: z.string().max(500).optional(),
});

type Answer = { ok: true; id: string; uploads: { fileId: string; token: string }[] } | { ok: false; error: string };

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "That didn't come through. Please try again." }, { status: 400 });
  }
  const parsed = report.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Please check the details." }, { status: 400 });
  const r = parsed.data;

  // The same report sent twice (a retry after a dropped connection) gets the same answer.
  const again = remembered<Answer>(r.key && `report:${r.key}`);
  if (again) return Response.json(again);
  if (r.company) return Response.json({ ok: true, id: "IA-THANKS", uploads: [] });
  if (!allow(`report:${clientKey(req.headers)}`, 4, 15)) {
    return Response.json({ ok: false, error: "You've sent a few reports already. The studio has them and is looking into it." }, { status: 429 });
  }

  const id = `IA-${Date.now().toString(36).toUpperCase()}`;
  const area = PROBLEM_AREAS[r.area].label;
  const severity = SEVERITY[r.severity];
  const isEmail = r.reach.includes("@");
  const d = r.device;
  const payload = {
    id,
    receivedAt: new Date().toISOString(),
    kind: "problem",
    title: `Problem · ${area} · ${severity.short} priority`,
    contact: {
      contactName: r.name || "(not given)",
      contactPhone: isEmail ? "" : r.reach,
      contactEmail: isEmail ? r.reach : "",
      preferredChannel: !r.reach ? "no reply needed" : isEmail ? "email" : "whatsapp",
      notes: r.details,
    },
    files: r.shots.map((s) => ({ id: s.id, name: s.name, kind: "image", size: s.size })),
    summary: [
      `What: ${area}`,
      `Priority: ${severity.short} (${severity.label.toLowerCase()})`,
      `What happened: ${r.details}`,
      r.where ? `Where: ${r.where}` : "",
      r.page && r.page !== r.where ? `Reported from: ${r.page}` : "",
      r.reach ? `Update them by ${isEmail ? "email" : "WhatsApp"}: ${r.reach}` : "They didn't ask for a reply",
      ...r.shots.map((s) => `Screenshot: ${s.name} (${s.size < 1048576 ? `${Math.max(1, Math.round(s.size / 1024))} KB` : `${(s.size / 1048576).toFixed(1)} MB`}) arriving in Drive`),
      [d.ua && `Browser: ${d.ua}`, d.screen && `screen ${d.screen}`, d.viewport && `window ${d.viewport}`, d.lang, d.tz, d.theme && `${d.theme} theme`]
        .filter(Boolean)
        .join(" · "),
      ...r.context.map((q) => `They asked Noor: ${q}`),
    ].filter(Boolean),
  };

  const result = await deliver(id, payload);
  if (!result.delivered && !result.stored) {
    console.error(`[report] ${id} not delivered${inboxConfigured() ? "" : ": REQUEST_INBOX_URL is not set"}`);
    return Response.json({ ok: false, error: "We couldn't send that just now. Please try again in a minute; nothing you typed is lost." }, { status: 502 });
  }
  const uploads = r.shots.map((s) => ({ fileId: s.id, token: uploadToken(id, s.id, s.size) })).filter((g): g is { fileId: string; token: string } => g.token !== null);
  const answer: Answer = { ok: true, id, uploads };
  remember(r.key && `report:${r.key}`, answer);
  return Response.json(answer);
}

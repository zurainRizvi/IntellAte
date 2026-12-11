"use server";

import { z } from "zod";
import { editorAction } from "@/editor/actions";
import { directionBySlug } from "@/editor/catalog";
import { estimateTier } from "@/editor/estimate";
import { composeCard, parseRecipe } from "@/editor/recipe";
import { deliver, inboxConfigured } from "@/lib/inbox";
import { allow, clientKey } from "@/lib/rate-limit";
import { headers } from "next/headers";
import { MAX_FILE, uploadToken } from "@/lib/upload-token";

export type UploadGrant = { fileId: string; token: string };
export type CreateState = { ok: true; id: string; uploads: UploadGrant[] } | { ok: false; error: string } | null;

const fileList = z
  .array(
    z.object({
      id: z.string().regex(/^[a-z0-9-]{6,40}$/),
      name: z.string().max(120),
      kind: z.enum(["video", "image", "doc"]),
      size: z.number().int().min(1).max(MAX_FILE),
      // A reference: for the studio to look at, never on the card.
      role: z.literal("reference").optional(),
      aspects: z.array(z.string().max(20)).max(10).optional(),
      note: z.string().max(280).optional(),
    }),
  )
  .max(12);

const contact = z.object({
  contactName: z.string().trim().min(1, "Please tell us your name").max(120),
  contactPhone: z.string().trim().min(7, "Please add a WhatsApp or phone number").max(40).regex(/^[+\d\s()-]+$/, "Numbers only, please"),
  contactEmail: z.union([z.literal(""), z.email("That email doesn't look right")]).default(""),
  preferredChannel: z.enum(["whatsapp", "call", "email"]),
  notes: z.string().max(4000).default(""),
});

/** What the on-device assistant missed and learned (no names, numbers or contact details). */
const lessons = z.object({
  missed: z.array(z.string().max(160)).max(30).default([]),
  learned: z.array(z.object({ phrase: z.string().max(160), actions: z.array(editorAction).max(6) })).max(30).default([]),
});
const scrub = (t: string) => t.replace(/\S+@\S+\.\w+/g, "").replace(/\+?\d[\d\s-]{6,}\d/g, "").replace(/\d+/g, "#").trim();

const brief = z.record(z.string().max(60), z.union([z.string().max(2000), z.array(z.string().max(200)).max(24)]));

/** One line per file for the owner: a reference says what the visitor likes about it. */
const fileLine = (f: { name: string; kind: string; size: number; role?: string; aspects?: string[]; note?: string }) =>
  f.role === "reference"
    ? `Reference (not on the card): ${f.name} (${f.kind}, ${(f.size / 1048576).toFixed(1)} MB)${f.aspects?.length ? `, for the ${f.aspects.join(", ")}` : ""}${f.note ? `: “${f.note}”` : ""}, arriving in Drive`
    : `File: ${f.name} (${f.kind}, ${(f.size / 1048576).toFixed(1)} MB) arriving in Drive`;

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

/**
 * One server action for everything the Create pages send: an editor card
 * (recipe + share link) or a cinematic/website brief. The request goes to the
 * owner's private inbox; the owner contacts the visitor. Nothing is charged.
 */
export async function submitCreation(_prev: CreateState, fd: FormData): Promise<CreateState> {
  const h = await headers();
  if (!allow(`create:${clientKey(h)}`, 4, 30)) return { ok: false, error: "That's a lot of requests in a short time. Please wait a minute and try again." };
  if (str(fd, "website")) return { ok: true, id: "IA-THANKS", uploads: [] }; // honeypot: bots fill hidden fields

  const c = contact.safeParse({
    contactName: str(fd, "contactName"),
    contactPhone: str(fd, "contactPhone"),
    contactEmail: str(fd, "contactEmail"),
    preferredChannel: str(fd, "preferredChannel") || "whatsapp",
    notes: str(fd, "notes"),
  });
  if (!c.success) return { ok: false, error: c.error.issues[0]?.message ?? "Please check the form." };
  if (c.data.preferredChannel === "email" && !c.data.contactEmail) return { ok: false, error: "Add an email, or choose WhatsApp." };

  let files: z.infer<typeof fileList> = [];
  try {
    const f = fileList.safeParse(JSON.parse(str(fd, "files") || "[]"));
    if (f.success) files = f.data;
  } catch {}

  const kind = str(fd, "kind");
  const id = `IA-${Date.now().toString(36).toUpperCase()}`;
  const base = { id, receivedAt: new Date().toISOString(), kind, contact: c.data, files };
  let payload: Record<string, unknown>;

  if (kind === "card") {
    let recipeJson: unknown = null;
    try {
      recipeJson = JSON.parse(str(fd, "recipe"));
    } catch {}
    const recipe = parseRecipe(recipeJson);
    if (!recipe) return { ok: false, error: "Your design didn't come through. Please try again." };
    const { needsFilm, report } = composeCard(recipe);
    const est = estimateTier(recipe);
    const link = str(fd, "draftLink");
    const names = [recipe.people.primary.en, recipe.people.secondary?.en].filter(Boolean).join(" & ");
    let taught: z.infer<typeof lessons> = { missed: [], learned: [] };
    try {
      const l = lessons.safeParse(JSON.parse(str(fd, "assistantLessons") || "{}"));
      if (l.success) taught = { missed: l.data.missed.map(scrub).filter(Boolean), learned: l.data.learned.map((x) => ({ ...x, phrase: scrub(x.phrase) })).filter((x) => x.phrase) };
    } catch {}
    payload = {
      ...base,
      title: `${names} · ${recipe.occasion} · ${directionBySlug(recipe.base)?.title ?? recipe.base}`,
      summary: [
        `Occasion: ${recipe.occasion} (${recipe.tone} wording)`,
        `Names: ${names}`,
        ...recipe.events.map((e) => `${e.name.en}: ${e.date} ${e.time}, ${e.venue}, ${e.city}`),
        `Style: ${directionBySlug(recipe.base)?.title ?? recipe.base}${recipe.palette.kind === "custom" ? `, custom ${recipe.palette.mode} palette from ${recipe.palette.color}` : ""}`,
        needsFilm ? "Needs a new film from the studio" : "Code scene / backdrop (no filming)",
        `Quote guide: ${est.tier} (${est.reasons.join("; ") || "base features"})`,
        ...recipe.wishes.map((w) => `Wish: ${w}`),
        ...files.map((f) => fileLine(f)),
        report.fixed.length ? `Legibility auto-fixes: ${report.fixed.length}` : "",
        // For improving the assistant (and the IntellAte LLM): one line each, machine-readable after the label.
        ...taught.missed.map((m) => `Assistant missed: ${m}`),
        ...taught.learned.map((x) => `Assistant lesson: ${JSON.stringify(x)}`),
      ].filter(Boolean),
      assistant: taught,
      draftLink: /^https?:\/\/[^\s]+#d=[A-Za-z0-9_-]+$/.test(link) ? link : "",
      recipe,
    };
  } else if (kind === "cinematic" || kind === "website") {
    // (files listed below with the brief)
    let b: unknown = null;
    try {
      b = JSON.parse(str(fd, "brief"));
    } catch {}
    const parsed = brief.safeParse(b);
    if (!parsed.success) return { ok: false, error: "Your brief didn't come through. Please try again." };
    payload = {
      ...base,
      title: `${kind === "website" ? "Website" : "Cinematic 3D"} · ${String(parsed.data.name ?? parsed.data.business ?? "brief")}`,
      summary: [...Object.entries(parsed.data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`), ...files.map((f) => fileLine(f))],
      brief: parsed.data,
    };
  } else {
    return { ok: false, error: "Unknown request type." };
  }

  const result = await deliver(id, payload);
  if (!result.delivered && !result.stored) {
    console.error(`[create] request ${id} not delivered${inboxConfigured() ? "" : ": REQUEST_INBOX_URL is not set"}`);
    return { ok: false, error: "We couldn't send your request just now. Please try again in a few minutes." };
  }
  const uploads = files.map((f) => ({ fileId: f.id, token: uploadToken(id, f.id, f.size) })).filter((g): g is UploadGrant => g.token !== null);
  return { ok: true, id, uploads };
}

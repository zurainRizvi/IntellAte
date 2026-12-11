import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { attributionLine, readAttribution } from "@/lib/attribution";

/**
 * Where visitor requests go. The site never shows the owner's contact details:
 * requests are posted to the owner's own inbox (a Google Apps Script web app
 * that writes to their Sheet and emails them; see docs/request-inbox.md).
 * Set REQUEST_INBOX_URL (+ REQUEST_INBOX_SECRET) in the hosting env.
 * In development, every request is also saved to .data/requests/.
 */
export type InboxResult = { delivered: boolean; stored: boolean };

/**
 * A visitor's text that starts with = + - or @ would run as a formula in the
 * owner's Sheet. A leading apostrophe makes Sheets keep it as plain text.
 */
const plain = (v: unknown) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
function sheetSafe(payload: Record<string, unknown>): Record<string, unknown> {
  const contact = payload.contact as Record<string, unknown> | undefined;
  return {
    ...payload,
    title: plain(payload.title),
    // The script already keeps the phone as text.
    contact: contact && Object.fromEntries(Object.entries(contact).map(([k, v]) => [k, k === "contactPhone" ? v : plain(v)])),
  };
}

export async function deliver(id: string, raw: Record<string, unknown>): Promise<InboxResult> {
  // Which post or ad brought this visitor (UTM tags saved on arrival), as a field and as a summary line.
  const attribution = await readAttribution();
  const summary = Array.isArray(raw.summary) ? raw.summary : [];
  const payload = sheetSafe({ ...raw, attribution, summary: [attributionLine(attribution), ...summary] });
  let stored = false;
  if (process.env.NODE_ENV !== "production") {
    try {
      const dir = path.join(process.cwd(), ".data", "requests");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, `${id}.json`), JSON.stringify(payload, null, 2), "utf8");
      stored = true;
    } catch {}
  }

  const url = process.env.REQUEST_INBOX_URL;
  if (!url) return { delivered: false, stored };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "text/plain;charset=utf-8" }, // Apps Script reads the raw body
      body: JSON.stringify({ secret: process.env.REQUEST_INBOX_SECRET ?? "", ...payload }),
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    // Apps Script answers 200 even when it refuses; it says "ok" only when the row and email are done.
    const text = await res.text();
    const delivered = res.ok && text.startsWith("ok");
    // The script's reply ("no" = secret mismatch, or Google's error page) says why; it never holds the secret.
    if (!delivered) console.error(`[inbox] ${id} refused: ${res.status} ${text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)}`);
    return { delivered, stored };
  } catch (err) {
    console.error(`[inbox] ${id} failed: ${err instanceof Error ? err.message : String(err)}`);
    return { delivered: false, stored };
  }
}

export const inboxConfigured = () => Boolean(process.env.REQUEST_INBOX_URL);

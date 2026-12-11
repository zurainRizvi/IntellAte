"use client";

/**
 * Sends a support form and never leaves the visitor guessing: a timeout, one
 * quiet retry on a dropped connection (with the same key, so the server
 * answers once), and a plain-English error for everything else.
 */
export type Sent<T> = ({ ok: true } & T) | { ok: false; error: string };

export const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export async function postForm<T>(url: string, body: Record<string, unknown>, key: string): Promise<Sent<T>> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { ok: false, error: "You're offline. Check your connection, then try again. Nothing you typed is lost." };
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, key }),
        signal: AbortSignal.timeout(25000),
      });
      const data = (await res.json().catch(() => null)) as Sent<T> | null;
      if (data && typeof data.ok === "boolean") return data;
      if (res.status >= 500 && attempt === 0) continue;
      return { ok: false, error: "That didn't go through. Please try again in a moment." };
    } catch {
      if (attempt === 0) continue;
    }
  }
  return { ok: false, error: "We couldn't reach the studio just now. Please try again; nothing you typed is lost." };
}

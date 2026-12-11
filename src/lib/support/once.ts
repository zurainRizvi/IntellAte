/**
 * Remembers the answer to each request key for 15 minutes, so a visitor whose
 * connection dropped after sending (and who taps Send again, or whose browser
 * retries) gets the same reference back instead of a second Sheet row.
 * In memory per server instance: best effort, like the rate limit.
 */
const seen = new Map<string, { at: number; value: unknown }>();
const TTL = 15 * 60 * 1000;

export function remembered<T>(key: string | undefined): T | undefined {
  if (!key) return undefined;
  const hit = seen.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > TTL) {
    seen.delete(key);
    return undefined;
  }
  return hit.value as T;
}

export function remember(key: string | undefined, value: unknown) {
  if (!key) return;
  seen.set(key, { at: Date.now(), value });
  if (seen.size > 2000) for (const k of [...seen.keys()].slice(0, 500)) seen.delete(k);
}

/** A request key from the browser: random, URL-safe, bounded. */
export const NONCE = /^[a-zA-Z0-9_-]{8,64}$/;

/**
 * Best-effort in-memory rate limit (per server instance). Free and good enough
 * to stop one visitor from draining the free LLM allowance; not a security wall.
 */
const buckets = new Map<string, { minute: number[]; day: number[] }>();

export function allow(key: string, perMinute: number, perDay: number): boolean {
  const now = Date.now();
  const b = buckets.get(key) ?? { minute: [], day: [] };
  b.minute = b.minute.filter((t) => now - t < 60_000);
  b.day = b.day.filter((t) => now - t < 86_400_000);
  if (b.minute.length >= perMinute || b.day.length >= perDay) {
    buckets.set(key, b);
    return false;
  }
  b.minute.push(now);
  b.day.push(now);
  buckets.set(key, b);
  if (buckets.size > 5000) for (const k of [...buckets.keys()].slice(0, 1000)) buckets.delete(k);
  return true;
}

export function clientKey(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "local";
}

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Upload permission for one declared file of one request. Signed with the
 * inbox secret, so only files the visitor listed when sending can be uploaded,
 * and only up to the size they declared, for two hours.
 */
export const CHUNK = 3 * 1024 * 1024;
export const MAX_FILE = 100 * 1024 * 1024;
const TTL = 2 * 60 * 60 * 1000;

const secret = () => process.env.REQUEST_INBOX_SECRET || (process.env.NODE_ENV === "production" ? null : "intellate-dev-only");

export function uploadToken(id: string, fileId: string, size: number, issued = Date.now()): string | null {
  const key = secret();
  if (!key) return null;
  const mac = createHmac("sha256", key).update(`${id}:${fileId}:${size}:${issued}`).digest("base64url").slice(0, 32);
  return `${issued.toString(36)}.${mac}`;
}

export function checkUploadToken(token: string, id: string, fileId: string, size: number): boolean {
  const [t, mac] = token.split(".");
  const issued = parseInt(t ?? "", 36);
  if (!mac || !Number.isFinite(issued) || Date.now() - issued > TTL) return false;
  const want = uploadToken(id, fileId, size, issued)?.split(".")[1];
  return Boolean(want) && want!.length === mac.length && timingSafeEqual(Buffer.from(want!), Buffer.from(mac));
}

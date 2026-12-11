import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { allow, clientKey } from "@/lib/rate-limit";
import { CHUNK, MAX_FILE, checkUploadToken } from "@/lib/upload-token";

/**
 * One piece (≤3 MB) of a visitor's file for a request they've sent. Pieces go
 * to the owner's inbox script, which stores them in the owner's Google Drive.
 * In development they're also saved under .data/requests/<id>/.
 */
const ID = /^IA-[A-Z0-9]{4,16}$/;
const FILE_ID = /^[a-z0-9-]{6,40}$/;

export async function POST(request: Request) {
  if (!allow(`upload:${clientKey(request.headers)}`, 60, 600)) return Response.json({ error: "Too many uploads" }, { status: 429 });
  const q = new URL(request.url).searchParams;
  const id = q.get("id") ?? "";
  const fileId = q.get("file") ?? "";
  const size = Number(q.get("size"));
  const part = Number(q.get("part"));
  const parts = Number(q.get("parts"));
  const name = (q.get("name") ?? "file").replace(/[^\p{L}\p{N} ._()-]/gu, "_").slice(0, 120);
  const type = (q.get("type") ?? "application/octet-stream").slice(0, 80);
  const ok =
    ID.test(id) &&
    FILE_ID.test(fileId) &&
    Number.isInteger(size) && size > 0 && size <= MAX_FILE &&
    Number.isInteger(parts) && parts === Math.ceil(size / CHUNK) &&
    Number.isInteger(part) && part >= 0 && part < parts &&
    checkUploadToken(q.get("token") ?? "", id, fileId, size);
  if (!ok) return Response.json({ error: "Upload not allowed" }, { status: 403 });

  const bytes = new Uint8Array(await request.arrayBuffer());
  const expected = part === parts - 1 ? size - CHUNK * (parts - 1) : CHUNK;
  if (bytes.length !== expected) return Response.json({ error: "Wrong piece size" }, { status: 400 });

  let stored = false;
  if (process.env.NODE_ENV !== "production") {
    const dir = path.join(process.cwd(), ".data", "requests", id);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${fileId}-${name}.part${part}`), bytes);
    stored = true;
  }
  const url = process.env.REQUEST_INBOX_URL;
  if (url) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret: process.env.REQUEST_INBOX_SECRET ?? "", action: "chunk", id, fileId, name, type, part, parts, data: Buffer.from(bytes).toString("base64") }),
        redirect: "follow",
        signal: AbortSignal.timeout(60000),
        cache: "no-store",
      });
      const text = await res.text();
      if (res.ok && text.startsWith("ok")) return Response.json({ ok: true });
    } catch {}
    return Response.json({ error: "Couldn't store that piece" }, { status: 502 });
  }
  return stored ? Response.json({ ok: true }) : Response.json({ error: "Uploads aren't set up" }, { status: 503 });
}

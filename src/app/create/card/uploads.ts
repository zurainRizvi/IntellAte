"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The visitor's own files (videos, pictures, documents). They stay in this
 * browser (IndexedDB) and are previewed with blob: URLs. Nothing is uploaded
 * until the visitor presses Send.
 */

export type UploadKind = "video" | "image" | "doc";
export type UploadMeta = {
  id: string;
  name: string;
  kind: UploadKind;
  type: string;
  size: number;
  added: number;
  text?: string;
  /** "reference": only for the studio to look at, never on the card. */
  role?: "reference" | "use";
  /** What the visitor likes about a reference ("colours", "layout"…) and their words. */
  aspects?: string[];
  note?: string;
  /** A picture's main colours, read on this device. */
  colors?: string[];
  /** Removed by the visitor: kept on this device for 30 days so it can be restored. */
  removedAt?: number;
};

/** How long a removed file can still be restored. */
export const KEEP_REMOVED_MS = 30 * 24 * 60 * 60 * 1000;

export const LIMITS: Record<UploadKind, number> = { video: 100 * 1024 * 1024, image: 10 * 1024 * 1024, doc: 10 * 1024 * 1024 };
export const ACCEPT = "video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp,application/pdf,.docx,.txt,.md";

const DB = "intellate-create";
const STORE = "uploads";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

type Row = UploadMeta & { blob: Blob };
const metaOf = (row: Row): UploadMeta => {
  const meta: Partial<Row> = { ...row };
  delete meta.blob;
  return meta as UploadMeta;
};

export function kindOf(file: File): UploadKind | null {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("image/")) return "image";
  if (file.type === "application/pdf" || /\.(pdf|docx|txt|md)$/i.test(file.name)) return "doc";
  return null;
}

/** A picture's three main colours, from a small copy drawn on this device. */
async function mainColours(file: File): Promise<string[]> {
  try {
    const bmp = await createImageBitmap(file);
    const c = document.createElement("canvas");
    c.width = 40;
    c.height = 40;
    const g = c.getContext("2d");
    if (!g) return [];
    g.drawImage(bmp, 0, 0, 40, 40);
    const px = g.getImageData(0, 0, 40, 40).data;
    const bins = new Map<string, { n: number; r: number; g: number; b: number }>();
    for (let i = 0; i < px.length; i += 4) {
      const [r, gg, b] = [px[i], px[i + 1], px[i + 2]];
      const k = `${r >> 5}-${gg >> 5}-${b >> 5}`;
      const e = bins.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
      e.n++;
      e.r += r;
      e.g += gg;
      e.b += b;
      bins.set(k, e);
    }
    const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
    return [...bins.values()]
      .sort((a, b) => b.n - a.n)
      .slice(0, 3)
      .map((e) => `#${hex(e.r / e.n)}${hex(e.g / e.n)}${hex(e.b / e.n)}`.toUpperCase());
  } catch {
    return [];
  }
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ------------------------------------------------------- reading documents */

async function pdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    pages.push(content.items.map((it) => ("str" in it ? it.str : "")).join(" "));
  }
  return pages.join("\n");
}

/** .docx is a zip: find word/document.xml, inflate it, keep the text. */
async function docxText(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(buf.buffer);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) {
    eocd = i;
    break;
  }
  if (eocd < 0) throw new Error("Not a .docx file");
  let p = view.getUint32(eocd + 16, true);
  const count = view.getUint16(eocd + 10, true);
  for (let n = 0; n < count; n++) {
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extra = view.getUint16(p + 30, true);
    const comment = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.slice(p + 46, p + 46 + nameLen));
    if (name === "word/document.xml") {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = buf.slice(start, start + size);
      const xml =
        method === 0
          ? new TextDecoder().decode(data)
          : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      return xml
        .replace(/<\/w:p>/g, "\n")
        .replace(/<w:tab\/>/g, " ")
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
    }
    p += 46 + nameLen + extra + comment;
  }
  throw new Error("No text found in this .docx");
}

export async function readDocument(file: File): Promise<string> {
  const text = /\.pdf$/i.test(file.name) || file.type === "application/pdf" ? await pdfText(file) : /\.docx$/i.test(file.name) ? await docxText(file) : await file.text();
  return text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 20000);
}

/* -------------------------------------------------------------------- hook */

export function useUploads() {
  const [items, setItems] = useState<UploadMeta[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const live = useRef<Record<string, string>>({});

  useEffect(() => {
    live.current = urls;
  }, [urls]);

  useEffect(() => {
    let alive = true;
    tx<Row[]>("readonly", (s) => s.getAll() as IDBRequest<Row[]>)
      .then((rows) => {
        if (!alive) return;
        // Removed more than 30 days ago: gone for good.
        const now = Date.now();
        const expired = rows.filter((r) => r.removedAt && now - r.removedAt > KEEP_REMOVED_MS);
        for (const r of expired) void tx("readwrite", (s) => s.delete(r.id)).catch(() => {});
        const kept = rows.filter((r) => !expired.includes(r));
        const made: Record<string, string> = {};
        for (const r of kept) if (r.kind !== "doc" && !r.removedAt) made[r.id] = URL.createObjectURL(r.blob);
        setUrls(made);
        setItems(kept.map((row) => metaOf(row)).sort((a, b) => a.added - b.added));
      })
      .catch(() => {});
    return () => {
      alive = false;
      Object.values(live.current).forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const add = useCallback(async (file: File): Promise<UploadMeta> => {
    const kind = kindOf(file);
    if (!kind) throw new Error("That file type isn't supported. Use MP4/MOV/WebM video, JPG/PNG/WebP pictures, or PDF, Word (.docx) or text documents.");
    if (file.size > LIMITS[kind]) throw new Error(`That ${kind} is too large (max ${Math.round(LIMITS[kind] / 1048576)} MB).`);
    const meta: UploadMeta = { id: newId(), name: file.name.slice(0, 120), kind, type: file.type || "application/octet-stream", size: file.size, added: Date.now() };
    if (kind === "doc") meta.text = await readDocument(file);
    if (kind === "image") meta.colors = await mainColours(file);
    await tx("readwrite", (s) => s.put({ ...meta, blob: file } satisfies Row));
    if (kind !== "doc") setUrls((u) => ({ ...u, [meta.id]: URL.createObjectURL(file) }));
    setItems((xs) => [...xs, meta]);
    return meta;
  }, []);

  /** Change a file's role or note (kept with the file on this device). */
  const update = useCallback(async (id: string, patch: Partial<Pick<UploadMeta, "role" | "aspects" | "note" | "removedAt">>) => {
    const row = await tx<Row | undefined>("readonly", (s) => s.get(id) as IDBRequest<Row | undefined>).catch(() => undefined);
    if (!row) return;
    const next = { ...row, ...patch };
    for (const k of Object.keys(patch) as (keyof typeof patch)[]) if (patch[k] === undefined) delete next[k];
    await tx("readwrite", (s) => s.put(next)).catch(() => {});
    setItems((xs) => xs.map((x) => (x.id === id ? metaOf(next) : x)));
  }, []);

  /** Removed files stay restorable on this device for 30 days, then they're deleted. */
  const remove = useCallback(
    async (id: string) => {
      await update(id, { removedAt: Date.now() });
      setUrls((u) => {
        if (u[id]) URL.revokeObjectURL(u[id]);
        const rest = { ...u };
        delete rest[id];
        return rest;
      });
    },
    [update],
  );

  const restore = useCallback(
    async (id: string) => {
      await update(id, { removedAt: undefined });
      const row = await tx<Row | undefined>("readonly", (s) => s.get(id) as IDBRequest<Row | undefined>).catch(() => undefined);
      if (row && row.kind !== "doc") setUrls((u) => ({ ...u, [id]: URL.createObjectURL(row.blob) }));
    },
    [update],
  );

  const blobFor = useCallback(async (id: string) => (await tx<Row | undefined>("readonly", (s) => s.get(id) as IDBRequest<Row | undefined>))?.blob, []);

  // What the rest of the editor sees: files not removed. Removed ones are listed separately.
  const current = items.filter((x) => !x.removedAt);
  const removed = items.filter((x) => x.removedAt);
  return { items: current, removed, urls, add, update, remove, restore, blobFor };
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The visitor's own files (videos, pictures, documents). They stay in this
 * browser (IndexedDB) and are previewed with blob: URLs. Nothing is uploaded
 * until the visitor presses Send.
 */

export type UploadKind = "video" | "image" | "doc";
export type UploadMeta = { id: string; name: string; kind: UploadKind; type: string; size: number; added: number; text?: string };

export const LIMITS: Record<UploadKind, number> = { video: 45 * 1024 * 1024, image: 10 * 1024 * 1024, doc: 10 * 1024 * 1024 };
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
        const made: Record<string, string> = {};
        for (const r of rows) if (r.kind !== "doc") made[r.id] = URL.createObjectURL(r.blob);
        setUrls(made);
        setItems(rows.map((row) => metaOf(row)).sort((a, b) => a.added - b.added));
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
    await tx("readwrite", (s) => s.put({ ...meta, blob: file } satisfies Row));
    if (kind !== "doc") setUrls((u) => ({ ...u, [meta.id]: URL.createObjectURL(file) }));
    setItems((xs) => [...xs, meta]);
    return meta;
  }, []);

  const remove = useCallback(async (id: string) => {
    await tx("readwrite", (s) => s.delete(id)).catch(() => {});
    setUrls((u) => {
      if (u[id]) URL.revokeObjectURL(u[id]);
      const rest = { ...u };
      delete rest[id];
      return rest;
    });
    setItems((xs) => xs.filter((x) => x.id !== id));
  }, []);

  const blobFor = useCallback(async (id: string) => (await tx<Row | undefined>("readonly", (s) => s.get(id) as IDBRequest<Row | undefined>))?.blob, []);

  return { items, urls, add, remove, blobFor };
}

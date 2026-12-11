"use client";

import { useEffect, useState } from "react";
import type { UploadGrant } from "./actions";

const CHUNK = 3 * 1024 * 1024;
export type SendableFile = { id: string; name: string; type: string; size: number; blob: () => Promise<Blob | undefined> };
export type FileProgress = { name: string; done: number; total: number; error?: string };

/** After a request is accepted, send each of the visitor's files in 3 MB pieces. */
export function useSendFiles(requestId: string | null, grants: UploadGrant[], files: SendableFile[]) {
  const [progress, setProgress] = useState<Record<string, FileProgress>>({});
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!requestId || !grants.length) return;
    let cancelled = false;
    (async () => {
      for (const g of grants) {
        const f = files.find((x) => x.id === g.fileId);
        if (!f) continue;
        const parts = Math.ceil(f.size / CHUNK);
        const set = (p: Partial<FileProgress>) => setProgress((s) => ({ ...s, [f.id]: { ...(s[f.id] ?? { name: f.name, done: 0, total: parts }), ...p } }));
        set({ done: 0 });
        const blob = await f.blob();
        if (!blob) {
          set({ error: "File missing on this device" });
          continue;
        }
        for (let part = 0; part < parts && !cancelled; part++) {
          const q = new URLSearchParams({ id: requestId, file: f.id, token: g.token, size: String(f.size), part: String(part), parts: String(parts), name: f.name, type: f.type });
          let ok = false;
          for (let attempt = 0; attempt < 3 && !ok; attempt++) {
            try {
              const res = await fetch(`/api/create/upload?${q}`, { method: "POST", body: blob.slice(part * CHUNK, (part + 1) * CHUNK) });
              ok = res.ok;
            } catch {}
          }
          if (!ok) {
            set({ error: "Couldn't send this file. We'll ask you for it when we get in touch." });
            break;
          }
          set({ done: part + 1 });
        }
      }
      if (!cancelled) setFinished(true);
    })();
    return () => {
      cancelled = true;
    };
    // Runs once per accepted request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  return { progress: Object.values(progress), finished };
}

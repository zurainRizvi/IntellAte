import { parseRecipe, type Recipe } from "./recipe";

/**
 * Drafts travel as a compressed recipe in the URL fragment (#d=…): free, no
 * server storage, and fragments never reach server logs.
 */
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeRecipe(r: Recipe): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(r));
  return b64url(await pipe(json, new CompressionStream("deflate-raw")));
}

export async function decodeRecipe(s: string): Promise<Recipe | null> {
  try {
    const raw = await pipe(fromB64url(s), new DecompressionStream("deflate-raw"));
    return parseRecipe(JSON.parse(new TextDecoder().decode(raw)));
  } catch {
    return null;
  }
}

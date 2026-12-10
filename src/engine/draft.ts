import { editableFields, type EditableField } from "./editable";
import type { CardConfig } from "./schema";

/**
 * Immutable get/set on a CardConfig by dot path ("events.0.venue").
 * Shared by the order studio today and the full editor later.
 */
type Json = Record<string, unknown> | unknown[];

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((cur, key) => (cur == null ? undefined : (cur as Record<string, unknown>)[key]), obj);
}

export function setPath<T>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split(".");
  const src = (obj ?? {}) as Json;
  const copy: Json = Array.isArray(src) ? [...src] : { ...src };
  const key = Array.isArray(copy) ? Number(head) : head;
  const current = (copy as Record<string | number, unknown>)[key];
  (copy as Record<string | number, unknown>)[key] = rest.length ? setPath(current, rest.join("."), value) : value;
  return copy as T;
}

const tierRank = { essential: 0, classic: 1, signature: 2, premium: 3 } as const;
export type TierName = keyof typeof tierRank;

/** Fields this design exposes, with whether the chosen tier unlocks them. */
export function fieldsFor(editable: string[], tier: TierName): (EditableField & { locked: boolean })[] {
  return editable
    .map((id) => editableFields[id])
    .filter((f): f is EditableField => Boolean(f))
    .map((f) => ({ ...f, locked: tierRank[f.minTier] > tierRank[tier] }));
}

/** Expand `events.*.x` into one concrete path per event. */
export function concretePaths(field: EditableField, config: CardConfig): { path: string; label: string }[] {
  if (!field.path.includes("*")) return [{ path: field.path, label: field.label }];
  return config.events.map((e, i) => ({ path: field.path.replace("*", String(i)), label: `${field.label} · ${e.name.en}` }));
}

/** Short, human summary of what changed vs. the sample, for the order note. */
export function diffSummary(base: CardConfig, draft: CardConfig, editable: string[]): string[] {
  const lines: string[] = [];
  for (const f of fieldsFor(editable, "premium")) {
    for (const { path, label } of concretePaths(f, draft)) {
      const a = getPath(base, path);
      const b = getPath(draft, path);
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
      const show = (v: unknown) =>
        v && typeof v === "object" && "en" in (v as object) ? (v as { en: string; ur?: string }).en : typeof v === "object" ? (v ? "on" : "off") : String(v);
      lines.push(`${label}: ${show(b)}`);
    }
  }
  return lines;
}

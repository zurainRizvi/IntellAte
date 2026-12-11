"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { applyAll, type EditorAction } from "@/editor/actions";
import { composeCard, parseRecipe, recipeFromCard, starterRecipe, type Recipe } from "@/editor/recipe";
import { decodeRecipe } from "@/editor/share";

const STORAGE = "intellate-create:v1";
const TOUCHED = "intellate-create:touched";

const composes = (r: Recipe) => {
  try {
    composeCard(r);
    return true;
  } catch {
    return false;
  }
};

/**
 * The editor's state: one Recipe with undo/redo. Every change is a commit;
 * consecutive commits with the same `key` (typing in one field) merge into one
 * undo step. Restores from a share link (#d=…) first, then this device.
 */
export function useDraft(uploadUrls: Record<string, string> = {}) {
  const [stack, setStack] = useState<{ items: Recipe[]; at: number; key: string | null }>(() => ({ items: [starterRecipe("nikah")], at: 0, key: null }));
  const [ready, setReady] = useState(false);
  const [fromLink, setFromLink] = useState(false);
  const [openedFrom, setOpenedFrom] = useState<string | null>(null);
  /** A draft the visitor already worked on (restored on this device): the chat edits it rather than starting over. */
  const [resumed, setResumed] = useState(false);
  const recipe = stack.items[stack.at];
  // Kept across React's double-run of effects in development, which would otherwise lose ?from=.
  const fromParam = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const hash = window.location.hash.match(/#d=([A-Za-z0-9_-]+)/)?.[1];
      let restored: Recipe | null = null;
      if (hash) {
        restored = await decodeRecipe(hash);
        if (restored && !cancelled) setFromLink(true);
      }
      if (!restored) {
        try {
          restored = parseRecipe(JSON.parse(localStorage.getItem(STORAGE) ?? "null"));
        } catch {}
      }
      if (cancelled) return;
      try {
        if (restored && !hash && localStorage.getItem(TOUCHED) === "1") setResumed(true);
      } catch {}
      // ?from=<design>: open a gallery card as it is. An earlier draft stays one undo away.
      const url = new URL(window.location.href);
      if (fromParam.current === undefined) fromParam.current = url.searchParams.get("from");
      const from = fromParam.current;
      const opened = from ? recipeFromCard(from) : null;
      const items = [restored && composes(restored) ? restored : null, opened].filter((x): x is Recipe => x !== null);
      if (items.length) setStack({ items, at: items.length - 1, key: null });
      if (opened) {
        setOpenedFrom(from);
        if (url.searchParams.has("from")) {
          url.searchParams.delete("from");
          window.history.replaceState(null, "", url.pathname + url.search + url.hash);
        }
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE, JSON.stringify(recipe));
    } catch {}
  }, [recipe, ready]);

  const commit = useCallback((next: Recipe | ((r: Recipe) => Recipe), key: string | null = null) => {
    try {
      localStorage.setItem(TOUCHED, "1");
    } catch {}
    setStack((s) => {
      const cur = s.items[s.at];
      const value = typeof next === "function" ? next(cur) : next;
      if (value === cur || !composes(value)) return s; // a change that can't make a valid card is dropped
      const base = s.items.slice(0, s.at + 1);
      if (key && key === s.key) base[base.length - 1] = value;
      else base.push(value);
      const items = base.slice(-60);
      return { items, at: items.length - 1, key };
    });
  }, []);

  // Actions apply to the latest recipe (a ref, so several in one tick chain correctly).
  const latest = useRef(recipe);
  useLayoutEffect(() => {
    latest.current = recipe;
  }, [recipe]);
  const act = useCallback(
    (actions: EditorAction[], key: string | null = null) => {
      const res = applyAll(latest.current, actions);
      latest.current = res.recipe;
      commit(res.recipe, key);
      return { notes: res.notes, errors: res.errors };
    },
    [commit],
  );

  const undo = useCallback(() => setStack((s) => ({ ...s, at: Math.max(0, s.at - 1), key: null })), []);
  const redo = useCallback(() => setStack((s) => ({ ...s, at: Math.min(s.items.length - 1, s.at + 1), key: null })), []);

  // Every recipe in the stack is known to compose (see commit), so this never throws.
  const composed = useMemo(() => composeCard(recipe, (id) => uploadUrls[id]), [recipe, uploadUrls]);

  return {
    recipe,
    ready,
    fromLink,
    resumed,
    openedFrom,
    commit,
    act,
    undo,
    redo,
    canUndo: stack.at > 0,
    canRedo: stack.at < stack.items.length - 1,
    config: composed.config,
    report: composed.report,
    needsFilm: composed.needsFilm,
  };
}

"use client";

import { usePathname } from "next/navigation";
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * The "Ask Noor" button on every page. The chat itself is only downloaded when
 * someone opens it (or hovers the button), so it costs nothing on first paint.
 */
const load = () => import("./ask-panel");
const AskPanel = lazy(load);

/** Pages that have their own assistant, or are shown inside another page. */
const HIDDEN = [/^\/create\/card/, /^\/card-lab/, /\/preview$/];

const noop = () => () => {};
const inFrame = () => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};
/** A card to show when the chat first loads (asked for before it was downloaded). */
export const PENDING = "ask:card";

/** Opens Noor from anywhere on the site, optionally with a support card. */
export function openNoor(card?: "callback" | "report" | "support") {
  window.dispatchEvent(new CustomEvent("noor:open", { detail: { card } }));
}

/** Left open on the previous page (this visit only). */
const wasOpen = () => sessionStorage.getItem("ask:open") === "1";

export function AskLauncher() {
  const pathname = usePathname() ?? "/";
  // Inside an iframe (a card shown in another page) there is no chat.
  const embedded = useSyncExternalStore(noop, inFrame, () => false);
  const reopened = useSyncExternalStore(noop, wasOpen, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? reopened;
  const [used, setUsed] = useState(false);
  const setOpen = (value: boolean) => {
    setChoice(value);
    if (value) setUsed(true);
    sessionStorage.setItem("ask:open", value ? "1" : "0");
  };

  const usedRef = useRef(used);
  useEffect(() => {
    usedRef.current = used;
  }, [used]);
  useEffect(() => {
    const onOpen = (e: Event) => {
      const card = (e as CustomEvent<{ card?: string }>).detail?.card;
      // Once the chat is loaded it adds the card itself; before that, it picks it up when it loads.
      if (card && !usedRef.current) sessionStorage.setItem(PENDING, card);
      setChoice(true);
      setUsed(true);
      sessionStorage.setItem("ask:open", "1");
    };
    window.addEventListener("noor:open", onOpen);
    return () => window.removeEventListener("noor:open", onOpen);
  }, []);

  if (embedded || HIDDEN.some((r) => r.test(pathname))) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          className="ask-fab"
          onClick={() => setOpen(true)}
          onPointerEnter={() => void load()}
          onFocus={() => void load()}
          aria-label="Ask Noor, our guide, about invitations, prices and where to start"
        >
          <span className="ask-fab-dot" aria-hidden="true" />
          <span className="ask-fab-text">Ask Noor</span>
        </button>
      )}
      {(used || open) && (
        <Suspense fallback={null}>
          <AskPanel open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

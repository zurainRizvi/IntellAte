"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { CardWidget } from "@/lib/ask/knowledge";
import { CallRequest, type CallDone } from "./call-request";

type Msg = { role: "user" | "assistant"; content: string };

const STORE = "ask:chat";
const GREETING: Msg = {
  role: "assistant",
  content:
    "Hi, I'm Noor 👋 I can help you pick the perfect invitation, explain our packages, or show you where to start. What are you celebrating?",
};
const STARTERS = ["Wedding invitations", "What do packages cost?", "Can I design my own?", "Do you make websites?", "Mehndi ke liye kya hai?"];

let cardsPromise: Promise<CardWidget[]> | null = null;
const loadCards = () =>
  (cardsPromise ??= fetch("/api/ask/cards")
    .then((r) => (r.ok ? (r.json() as Promise<CardWidget[]>) : []))
    .catch(() => {
      cardsPromise = null;
      return [];
    }));

export default function AskPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  // Only ever rendered in the browser (after the visitor opens the chat), so storage is safe to read here.
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null");
      if (Array.isArray(saved) && saved.length) return saved as Msg[];
    } catch {}
    return [GREETING];
  });
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [cards, setCards] = useState<Map<string, CardWidget>>(new Map());
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    loadCards().then((list: CardWidget[]) => setCards(new Map(list.map((c) => [c.slug, c]))));
  }, []);

  useEffect(() => {
    if (!busy) sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-30)));
  }, [messages, busy]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const send = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || busy) return;
      const history: Msg[] = [...messages, { role: "user", content: q }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setDraft("");
      setBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;
      let answer = "";
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          // The greeting is the site's, not part of what the model said.
          body: JSON.stringify({ messages: history.filter((m) => m !== GREETING), page: pathname }),
          signal: controller.signal,
        });
        if (!res.body) throw new Error("no body");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          answer += decoder.decode(value, { stream: true });
          const shown = answer;
          setMessages((list) => [...list.slice(0, -1), { role: "assistant", content: shown }]);
        }
      } catch {
        if (!controller.signal.aborted && !answer) answer = "Sorry, I lost my connection for a second. Could you ask that again?";
      }
      setMessages((list) => [...list.slice(0, -1), { role: "assistant", content: answer.trim() || "Sorry, could you say that another way?" }]);
      setBusy(false);
      abortRef.current = null;
    },
    [busy, messages, pathname],
  );

  useEffect(() => () => abortRef.current?.abort(), []);

  /** Adds Noor's call card without asking the model (the header button). */
  // Only one call card is ever open: the latest unsent one. Older unsent ones are hidden.
  const liveCall = messages.findLastIndex((m) => m.role === "assistant" && m.content.includes("[[callback]]"));

  const offerCall = () => {
    if (busy) return;
    if (liveCall >= 0) {
      // Already open: bring it into view instead of adding another.
      const card = listRef.current?.querySelector<HTMLElement>(".call-card:not(.call-done)");
      card?.scrollIntoView({ behavior: "smooth", block: "center" });
      card?.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
      return;
    }
    setMessages((list) => [
      ...list,
      { role: "assistant", content: "Of course! A designer can call you at a time that suits you. Pick a slot below.\n[[callback]]" },
    ]);
  };

  /** Swap a call card for its confirmation, so it stays confirmed after a reload. */
  const callDone = (index: number, d: CallDone) =>
    setMessages((list) =>
      list.map((m, i) => (i === index ? { ...m, content: m.content.replace("[[callback]]", `[[callback-done:${d.id}|${d.when}|${d.how}]]`) } : m)),
    );

  const userQuestions = messages.filter((m) => m.role === "user").map((m) => m.content.slice(0, 300)).slice(-4);

  const restart = () => {
    abortRef.current?.abort();
    setMessages([GREETING]);
    sessionStorage.removeItem(STORE);
    inputRef.current?.focus();
  };

  // On a phone the chat covers the page, so following a link closes it.
  const onFollow = () => {
    if (window.matchMedia("(max-width: 640px)").matches) onClose();
  };

  return (
    <aside className="ask-panel" data-open={open ? "" : undefined} aria-label="Chat with Noor, IntellAte's guide" hidden={!open}>
      <header className="ask-head">
        <span className="ask-avatar" aria-hidden="true">
          N
        </span>
        <div className="ask-who">
          <strong>Noor</strong>
          <span>Your IntellAte guide</span>
        </div>
        <button type="button" className="ask-call" onClick={offerCall} disabled={busy} aria-label="Request a call from the studio">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              fill="currentColor"
              d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
            />
          </svg>
          <span>Call me</span>
        </button>
        <button type="button" className="ask-icon" onClick={restart} aria-label="Start a new chat" title="New chat">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
          </svg>
        </button>
        <button type="button" className="ask-icon" onClick={onClose} aria-label="Close chat" title="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <div className="ask-list" ref={listRef} role="log" aria-live="polite" aria-busy={busy}>
        {messages.map((m, i) => (
          <div key={i} className={`ask-msg ask-${m.role}`}>
            {m.role === "assistant" ? (
              m.content ? (
                <Answer
                  text={i === liveCall ? m.content : m.content.replaceAll("[[callback]]", "")}
                  cards={cards}
                  streaming={busy && i === messages.length - 1}
                  onFollow={onFollow}
                  call={(done) => (
                    <CallRequest
                      topic={userQuestions.at(-1) ?? ""}
                      context={userQuestions}
                      page={pathname ?? ""}
                      done={done}
                      onDone={(d) => callDone(i, d)}
                    />
                  )}
                />
              ) : (
                <span className="ask-typing" aria-label="Noor is typing">
                  <i />
                  <i />
                  <i />
                </span>
              )
            ) : (
              <p>{m.content}</p>
            )}
          </div>
        ))}
        {messages.length === 1 && (
          <div className="ask-starters">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <textarea
          ref={inputRef}
          value={draft}
          rows={1}
          maxLength={1200}
          placeholder="Ask about designs, prices, timing…"
          aria-label="Your message"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(draft);
            }
          }}
        />
        <button type="submit" className="ask-send" disabled={busy || !draft.trim()} aria-label="Send">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" />
          </svg>
        </button>
      </form>
      <p className="ask-note">Noor is an AI guide and can make mistakes. Nothing is charged here.</p>
    </aside>
  );
}

/** Designs the answer talks about: its card markers, its design links, or (failing those) design names it mentions. */
function mentioned(text: string, cards: Map<string, CardWidget>): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(/\/(?:invitations|order)\/([a-z0-9-]+)|from=([a-z0-9-]+)/g)) found.push(m[1] ?? m[2]);
  for (const c of cards.values()) {
    const name = c.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^\\p{L}])${name}($|[^\\p{L}])`, "iu").test(text)) found.push(c.slug);
  }
  return [...new Set(found)].filter((s) => cards.has(s)).slice(0, 3);
}

/** The answer's text, with its [[card:slug]] markers turned into rows of cards. */
function Answer({
  text,
  cards,
  streaming,
  onFollow,
  call,
}: {
  text: string;
  cards: Map<string, CardWidget>;
  streaming: boolean;
  onFollow: () => void;
  call: (done: CallDone | null) => ReactNode;
}) {
  // Hide a card marker that's still being written.
  let clean = streaming ? text.replace(/\[\[[^\]\n]*\]?$/, "") : text;
  // The model sometimes writes the call card as a link: [book a call](/callback). Show the card instead.
  if (/\]\((?:\/|#)?callback\)/.test(clean)) {
    clean = clean.replace(/\[([^\]]+)\]\((?:\/|#)?callback\)/g, "$1");
    if (!clean.includes("[[callback")) clean += "\n[[callback]]";
  }
  type Block = { kind: "text"; lines: string[] } | { kind: "cards"; slugs: string[] } | { kind: "call"; done: CallDone | null };
  const blocks: Block[] = [];
  const addText = (line: string) => {
    const last = blocks.at(-1);
    if (last?.kind === "text") last.lines.push(line);
    else if (line) blocks.push({ kind: "text", lines: [line] });
  };
  for (const raw of clean.split("\n")) {
    // A call card: [[callback]], or [[callback-done:ID|when|how]] once sent. Only one per answer.
    const callMark = raw.match(/\[\[callback(?:-done:([^|\]]+)\|([^|\]]+)\|([^\]]+))?\]\]/);
    let line = raw;
    if (callMark && callMark.index !== undefined) {
      if (!streaming && !blocks.some((b) => b.kind === "call")) {
        const before = raw.slice(0, callMark.index).trim();
        if (before) addText(before);
        blocks.push({ kind: "call", done: callMark[1] ? { id: callMark[1], when: callMark[2], how: callMark[3] } : null });
        line = raw.slice(callMark.index + callMark[0].length);
      }
      line = line.replace(/\[\[callback[^\]]*\]\]/g, "");
      if (!line.trim()) continue;
    }
    const slugs = [...line.matchAll(/\[\[card:([a-z0-9-]+)\]\]/g)].map((m) => m[1]);
    const rest = line.replace(/\[\[card:[a-z0-9-]+\]\]/g, "").trim();
    if (rest || !slugs.length) addText(rest);
    if (slugs.length) {
      const last = blocks.at(-1);
      if (last?.kind === "cards") last.slugs.push(...slugs);
      else blocks.push({ kind: "cards", slugs });
    }
  }
  // The model sometimes names a design without its card: show the card anyway.
  if (!streaming && !blocks.some((b) => b.kind === "cards")) {
    const slugs = mentioned(clean, cards);
    if (slugs.length) blocks.push({ kind: "cards", slugs });
  }
  return (
    <>
      {blocks.map((b, i) => {
        if (b.kind === "call") return <div key={i}>{call(b.done)}</div>;
        if (b.kind === "cards") {
          const tiles = [...new Set(b.slugs)].map((s) => cards.get(s)).filter((c): c is CardWidget => Boolean(c));
          return tiles.length ? (
            <div className="ask-cards" key={i}>
              {tiles.map((c) => (
                <CardTile key={c.slug} card={c} onFollow={onFollow} />
              ))}
            </div>
          ) : null;
        }
        // Trim blank lines at the edges; blank lines inside become paragraph gaps.
        const lines = b.lines.join("\n").trim().split(/\n{2,}|\n/);
        if (!lines.some(Boolean)) return null;
        return (
          <div className="ask-text" key={i}>
            {b.lines
              .join("\n")
              .trim()
              .split("\n")
              .map((l, j) =>
                l ? (
                  <p key={j} className={/^[-•*]\s/.test(l) ? "ask-li" : /^\d+[.)]\s/.test(l) ? "ask-li" : undefined}>
                    {inline(l.replace(/^[-•*]\s+/, "").replace(/^\d+[.)]\s+/, "").replace(/^#+\s*/, ""), onFollow)}
                  </p>
                ) : (
                  <span key={j} className="ask-gap" aria-hidden="true" />
                ),
              )}
          </div>
        );
      })}
    </>
  );
}

/** **bold** and [label](/internal/path). Anything else stays plain text. */
function inline(line: string, onFollow: () => void): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let at = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m.index > at) out.push(line.slice(at, m.index));
    if (m[1]) out.push(<strong key={m.index}>{m[1]}</strong>);
    else if (/^\/(?!\/)|^#/.test(m[3])) {
      out.push(
        <Link key={m.index} href={m[3]} className="ask-link" onClick={onFollow}>
          {m[2]}
        </Link>,
      );
    } else out.push(<Fragment key={m.index}>{m[2]}</Fragment>);
    at = m.index + m[0].length;
  }
  if (at < line.length) out.push(line.slice(at));
  return out;
}

function CardTile({ card, onFollow }: { card: CardWidget; onFollow: () => void }) {
  return (
    <article className="ask-card" style={{ ["--c-bg" as string]: card.palette.bg, ["--c-accent" as string]: card.palette.accent, ["--c-ink" as string]: card.palette.ink }}>
      <Link href={card.href} className="ask-card-art" onClick={onFollow} aria-label={`Open ${card.title}`}>
        {card.poster ? (
          // eslint-disable-next-line @next/next/no-img-element -- small poster, already sized for phones
          <img src={card.poster} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="ask-card-mono">{card.title}</span>
        )}
        {card.isNew && <span className="ask-card-new">New</span>}
      </Link>
      <div className="ask-card-body">
        <span className="ask-card-eyebrow">{card.eyebrow}</span>
        <strong>{card.title}</strong>
        <span className="ask-card-meta">
          {card.events.join(" · ")} · <b>{card.price}</b>
        </span>
        <div className="ask-card-actions">
          <Link href={card.href} onClick={onFollow}>
            View live
          </Link>
          {card.liveUrl ? (
            <a href={card.liveUrl} target="_blank" rel="noopener noreferrer">
              Demo ↗
            </a>
          ) : (
            <Link href={`/order/${card.slug}`} onClick={onFollow}>
              Order
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

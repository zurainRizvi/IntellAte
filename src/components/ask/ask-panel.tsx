"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CardWidget } from "@/lib/ask/knowledge";
import { ProblemReport } from "@/components/support/problem-report";
import { Icon } from "@/components/support/icon";
import { WidgetBoundary } from "@/components/support/widget-boundary";
import { looksLikePath, pageName } from "@/lib/support/pages";
import { PENDING } from "./ask-launcher";
import { CallRequest, type CallDone } from "./call-request";

/** The cards Noor can put in the chat, and the line she introduces each with. */
type Widget = "callback" | "report";
const WIDGETS: Record<Widget, { intro: string; href: string; label: string }> = {
  callback: { intro: "Of course! A designer can call you at a time that suits you. Pick a slot below.", href: "/schedule", label: "Schedule a call" },
  report: { intro: "Sorry about that. Tell me what went wrong and it goes straight to the studio.", href: "/report", label: "Report a problem" },
};
const MARK = /\[\[(callback|report)(?:-done:([^\]]*))?\]\]/;
const ANY_MARK = /\[\[(?:callback|report|support)[^\]]*\]\]/g; // [[support]] was the old help card: dropped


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
    let list: Msg[] = [GREETING];
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null");
      if (Array.isArray(saved) && saved.length && saved.every((m) => m && typeof m.content === "string")) list = saved as Msg[];
      const pending = sessionStorage.getItem(PENDING) as Widget | null;
      sessionStorage.removeItem(PENDING);
      if (pending && pending in WIDGETS && !list.some((m) => m.content.includes(`[[${pending}]]`))) {
        list = [...list, { role: "assistant", content: `${WIDGETS[pending].intro}\n[[${pending}]]` }];
      }
    } catch {}
    return list;
  });
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [cards, setCards] = useState<Map<string, CardWidget>>(new Map());
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  /*
   * Pin the panel to the part of the screen the visitor can actually see. On iPhone
   * Safari the keyboard and the bottom toolbar change that area (sending the report
   * closes the keyboard and brings the toolbar back), and a panel fixed to the layout
   * viewport's bottom ends up under the toolbar.
   */
  useEffect(() => {
    const el = panelRef.current;
    const vv = window.visualViewport;
    if (!open || !el || !vv) return;
    const fit = () => {
      el.style.top = `${vv.offsetTop}px`;
      el.style.height = `${vv.height}px`;
      el.style.bottom = "auto";
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      el.style.top = el.style.height = el.style.bottom = "";
    };
  }, [open]);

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

  // One open card of each kind: the latest unsent one. Older unsent ones are hidden.
  const live = useMemo<Record<Widget, number>>(() => {
    const last = (w: Widget) => messages.findLastIndex((m) => m.role === "assistant" && m.content.includes(`[[${w}]]`));
    return { callback: last("callback"), report: last("report") };
  }, [messages]);
  const shown = (m: Msg, i: number) =>
    (Object.keys(live) as Widget[]).reduce((text, w) => (i === live[w] ? text : text.replaceAll(`[[${w}]]`, "")), m.content);

  /** Puts a card in the chat without asking the model (the action bar), or brings the open one into view. */
  const offer = useCallback(
    (w: Widget) => {
      if (busy) return;
      if (live[w] >= 0) {
        const card = listRef.current?.querySelector<HTMLElement>(`[data-widget="${w}"]`);
        card?.scrollIntoView({ behavior: "smooth", block: "center" });
        card?.querySelector<HTMLElement>("button:not([disabled]), input, textarea")?.focus({ preventScroll: true });
        return;
      }
      setMessages((list) => [...list, { role: "assistant", content: `${WIDGETS[w].intro}\n[[${w}]]` }]);
    },
    [busy, live],
  );

  // Other parts of the site (the help page) can ask the open chat for a card.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const w = (e as CustomEvent<{ card?: Widget }>).detail?.card;
      if (w && w in WIDGETS) offer(w);
    };
    window.addEventListener("noor:open", onOpen);
    return () => window.removeEventListener("noor:open", onOpen);
  }, [offer]);

  /** Swap a card for its confirmation, so it stays confirmed after a reload. */
  const markDone = (index: number, w: Widget, detail: string) => {
    // Close the phone keyboard the form left open, so the chat settles back above Safari's toolbar.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setMessages((list) => list.map((m, i) => (i === index ? { ...m, content: m.content.replace(`[[${w}]]`, `[[${w}-done:${detail.replace(/[\]\n]/g, " ")}]]`) } : m)));
  };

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
    <aside ref={panelRef} className="ask-panel" data-open={open ? "" : undefined} aria-label="Chat with Noor, IntellAte's guide" hidden={!open}>
      <header className="ask-head">
        <span className="ask-avatar" aria-hidden="true">
          N
        </span>
        <div className="ask-who">
          <strong>Noor</strong>
          <span>Your IntellAte guide</span>
        </div>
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
      <nav className="ask-actions" aria-label="Support">
        <button type="button" onClick={() => offer("callback")} disabled={busy}>
          <Icon fill d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
          <span>Schedule a call</span>
        </button>
        <button type="button" onClick={() => offer("report")} disabled={busy}>
          <Icon d="M12 3 2 20h20L12 3zm0 6v5m0 3v.5" />
          <span>Report a problem</span>
        </button>
      </nav>

      <div className="ask-list" ref={listRef} role="log" aria-live="polite" aria-busy={busy}>
        {messages.map((m, i) => (
          <div key={i} className={`ask-msg ask-${m.role}`}>
            {m.role === "assistant" ? (
              m.content ? (
                <Answer
                  text={shown(m, i)}
                  cards={cards}
                  streaming={busy && i === messages.length - 1}
                  onFollow={onFollow}
                  widget={(w, done) => (
                    <WidgetBoundary href={WIDGETS[w].href} label={`Open ${WIDGETS[w].label}`}>
                      <div data-widget={done === null ? w : undefined}>
                        {w === "callback" ? (
                          <CallRequest
                            topic={userQuestions.at(-1) ?? ""}
                            context={userQuestions}
                            page={pathname ?? ""}
                            done={done ? callDoneOf(done) : null}
                            onDone={(d) => markDone(i, "callback", `${d.id}|${d.when}|${d.how}`)}
                          />
                        ) : (
                          <ProblemReport
                            page={pathname ?? ""}
                            place={pageName(pathname ?? "/", (slug) => cards.get(slug)?.title)}
                            context={userQuestions}
                            done={done ? { id: done } : null}
                            onDone={(d) => markDone(i, "report", d.id)}
                          />
                        )}
                      </div>
                    </WidgetBoundary>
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
  widget,
}: {
  text: string;
  cards: Map<string, CardWidget>;
  streaming: boolean;
  onFollow: () => void;
  widget: (w: Widget, done: string | null) => ReactNode;
}) {
  // Hide a card marker that's still being written.
  let clean = (streaming ? text.replace(/\[\[[^\]\n]*\]?$/, "") : text)
    // Internal words never reach the visitor: "(slug: sitara)", "(id: …)", "slug".
    .replace(/\s*\((?:slug|id|route|path)\s*[:=][^)]*\)/gi, "")
    .replace(/\bslugs?\b/gi, "design name")
    // The model sometimes spaces a marker out: "[[card: sitara]]" → "[[card:sitara]]".
    .replace(/\[\[\s*([a-z-]+)\s*(?::\s*([^\]]*?))?\s*\]\]/gi, (_, k: string, v?: string) => (v ? `[[${k.toLowerCase()}:${v}]]` : `[[${k.toLowerCase()}]]`));
  // The model sometimes writes the call card as a link: [book a call](/callback). Show the card instead.
  if (/\]\((?:\/|#)?callback\)/.test(clean)) {
    clean = clean.replace(/\[([^\]]+)\]\((?:\/|#)?callback\)/g, "$1");
    if (!clean.includes("[[callback")) clean += "\n[[callback]]";
  }
  type Block = { kind: "text"; lines: string[] } | { kind: "cards"; slugs: string[] } | { kind: "widget"; widget: Widget; done: string | null };
  const blocks: Block[] = [];
  const addText = (line: string) => {
    const last = blocks.at(-1);
    if (last?.kind === "text") last.lines.push(line);
    else if (line) blocks.push({ kind: "text", lines: [line] });
  };
  for (const raw of clean.split("\n")) {
    // A support card ([[callback]], [[report]]) or its confirmation ([[report-done:…]]). One per answer.
    const mark = raw.match(MARK);
    let line = raw;
    if (mark && mark.index !== undefined) {
      if (!streaming && !blocks.some((b) => b.kind === "widget")) {
        const before = raw.slice(0, mark.index).trim();
        if (before) addText(before);
        blocks.push({ kind: "widget", widget: mark[1] as Widget, done: mark[2] ?? null });
        line = raw.slice(mark.index + mark[0].length);
      }
      line = line.replace(ANY_MARK, "");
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
        if (b.kind === "widget") return <Fragment key={i}>{widget(b.widget, b.done)}</Fragment>;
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
                  <p key={j} className={/^[-•*]\s/.test(l) ? "ask-li" : /^\d+[.)]\s/.test(l) ? "ask-step" : undefined}>
                    {inline(l.replace(/^[-•*]\s+/, "").replace(/^#+\s*/, ""), onFollow, (slug) => cards.get(slug)?.title)}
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

/**
 * **bold** and [label](/internal/path). Anything else stays plain text. A path
 * that slipped into the words ("go to /contact") becomes a link with a human
 * name, and so does a link whose label is just its path.
 */
function inline(line: string, onFollow: () => void, titleOf: (slug: string) => string | undefined): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(?<![\w/.])(\/(?:[a-z#][\w\-/?=&#.]*)?)(?=$|[\s.,!?;:)])/g;
  let at = 0;
  let m: RegExpExecArray | null;
  const link = (href: string, label: string, key: number) => (
    <Link key={key} href={href} className="ask-link" onClick={onFollow}>
      {looksLikePath(label) ? pageName(href, titleOf) : label}
    </Link>
  );
  while ((m = re.exec(line))) {
    if (m.index > at) out.push(line.slice(at, m.index));
    // `code`: a design's internal name shows as its real name; anything else as plain words.
    if (m[1]) out.push(<Fragment key={m.index}>{titleOf(m[1].trim()) ?? m[1]}</Fragment>);
    else if (m[2]) out.push(<strong key={m.index}>{m[2]}</strong>);
    else if (m[5]) out.push(link(m[5].replace(/[.]+$/, ""), m[5], m.index));
    else if (/^\/(?!\/)|^#/.test(m[4])) out.push(link(m[4], m[3], m.index));
    else out.push(<Fragment key={m.index}>{m[3]}</Fragment>);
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

/** "ID|when|how", as saved in the chat once a call request is sent. */
function callDoneOf(done: string): CallDone {
  const [id = "", when = "", how = ""] = done.split("|");
  return { id, when, how };
}

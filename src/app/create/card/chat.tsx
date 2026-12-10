"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, Cpu, Paperclip, Sparkles } from "lucide-react";
import { respondToDocument, respondWithRules } from "@/editor/assistant/rules";
import type { AssistantReply, ChatMessage } from "@/editor/assistant/types";
import { directionBySlug } from "@/editor/catalog";
import type { EditorAction } from "@/editor/actions";
import type { Recipe } from "@/editor/recipe";
import { ACCEPT, type UploadMeta } from "./uploads";

type Bubble = ChatMessage & { directions?: string[]; source?: "rules" | "llm" };

const OPENERS = [
  "A calm navy and silver nikah for Amal and Hadi in Lahore on 15 October",
  "A fun yellow mehndi for Sana & Bilal in Karachi",
  "Daniya's 30th birthday, neon and bold",
  "Grand opening for our company, modern and clean",
];

/**
 * The assistant panel. Uses the owner's LLM when the server has one set up,
 * and the on-device rule assistant otherwise (or whenever the LLM fails).
 */
export function AssistantChat({
  recipe,
  onReplace,
  onActions,
  onPickDirection,
  started,
  uploads,
  openedFrom,
}: {
  recipe: Recipe;
  onReplace: (r: Recipe, directions?: string[]) => void;
  onActions: (a: EditorAction[]) => { notes: string[]; errors: string[] };
  onPickDirection: (slug: string) => void;
  started: boolean;
  uploads: { items: UploadMeta[]; add: (f: File) => Promise<UploadMeta> };
  openedFrom: string | null;
}) {
  const [messages, setMessages] = useState<Bubble[]>([
    { role: "assistant", content: "Hi! Tell me about your event: who, what, when, where and the feeling you want. I'll set up the card, and you can change anything after." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [llm, setLlm] = useState<{ enabled: boolean; label: string | null }>({ enabled: false, label: null });
  const [suggestions, setSuggestions] = useState<string[]>(started ? ["Make it more elegant", "Use a dark palette", "Show me other styles"] : OPENERS);
  const listRef = useRef<HTMLDivElement>(null);
  const firstDone = useRef(started);
  const fileInput = useRef<HTMLInputElement>(null);

  // Opened a gallery card as designed: say so, and treat the card as already started.
  const greeted = useRef<string | null>(null);
  useEffect(() => {
    if (!openedFrom || greeted.current === openedFrom) return;
    greeted.current = openedFrom;
    firstDone.current = true;
    const title = directionBySlug(openedFrom)?.title ?? openedFrom;
    setMessages((m) => [...m, { role: "assistant", content: `You're editing ${title} exactly as designed. Change any word, colour, font, layout or film, or tell me what you'd like: "put our names in", "make it emerald", "use my video for the opening".` }]);
    setSuggestions(["Put our names in", "Generate a new theme", "Use a different film", "Formal wording"]);
  }, [openedFrom]);

  /** Documents travel to the online assistant as reference text (never as instructions). */
  const documents = () => {
    let budget = 8000;
    return uploads.items
      .filter((u) => u.kind === "doc" && u.text)
      .map((u) => {
        const text = u.text!.slice(0, Math.max(0, budget));
        budget -= text.length;
        return { name: u.name, text };
      })
      .filter((d) => d.text);
  };

  async function attach(files: FileList | null) {
    if (!files?.length || busy) return;
    for (const f of [...files].slice(0, 4)) {
      setMessages((m) => [...m, { role: "user", content: `📎 ${f.name}` }]);
      let meta: UploadMeta;
      try {
        meta = await uploads.add(f);
      } catch (e) {
        setMessages((m) => [...m, { role: "assistant", content: (e as Error).message }]);
        continue;
      }
      if (meta.kind === "video") {
        onActions([{ type: "setMedia", slot: "opening", media: { kind: "upload", id: meta.id, name: meta.name, type: "video" } }]);
        setMessages((m) => [...m, { role: "assistant", content: `Your video now plays at the opening. It stays on this device until you send the card. You can move it to another page in the Media tab.` }]);
      } else if (meta.kind === "image") {
        onActions([{ type: "setMedia", slot: 0, media: { kind: "upload", id: meta.id, name: meta.name, type: "image" } }]);
        setMessages((m) => [...m, { role: "assistant", content: `Your picture is now on the ${recipe.events[0].name.en} page. Pick other pages for it in the Media tab.` }]);
      } else if (llm.enabled && firstDone.current) {
        await ask(`I've attached “${meta.name}”. Please use it to fill in the card (names, dates, venues, wording).`, [{ name: meta.name, text: (meta.text ?? "").slice(0, 8000) }]);
      } else {
        const answer = respondToDocument(meta.name, meta.text ?? "", recipe, { first: !firstDone.current });
        firstDone.current = true;
        if (answer.replace) onReplace(answer.replace, answer.directions);
        if (answer.actions.length) onActions(answer.actions);
        setMessages((m) => [...m, { role: "assistant", content: answer.reply, directions: answer.directions, source: "rules" }]);
        if (answer.suggestions.length) setSuggestions(answer.suggestions);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  useEffect(() => {
    fetch("/api/assistant", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { enabled?: boolean; label?: string } | null) => d?.enabled && setLlm({ enabled: true, label: d.label ?? "IntellAte AI" }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function ask(text: string, docs = documents()) {
    const content = text.trim().slice(0, 1200);
    if (!content || busy) return;
    const history: Bubble[] = [...messages, { role: "user", content }];
    setMessages(history);
    setInput("");
    setBusy(true);

    let answer: AssistantReply | null = null;
    // A first description is always parsed on-device: it rebuilds the whole card deterministically.
    const first = !firstDone.current;
    if (llm.enabled && !first) {
      try {
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history.slice(-12).map(({ role, content: c }) => ({ role, content: c })), recipe, documents: docs }),
        });
        if (res.ok) answer = { ...(await res.json()), source: "llm" };
      } catch {}
    }
    if (!answer) answer = { ...respondWithRules(content, recipe, { first }), source: "rules" };
    firstDone.current = true;

    let extra = "";
    if (answer.replace) onReplace(answer.replace, answer.directions);
    if (answer.actions.length) {
      const { errors } = onActions(answer.actions);
      if (errors.length) extra = ` (${errors.join(" ")})`;
    }
    setMessages((m) => [...m, { role: "assistant", content: `${answer.reply}${extra}`, directions: answer.directions, source: answer.source }]);
    if (answer.suggestions?.length) setSuggestions(answer.suggestions.slice(0, 4));
    setBusy(false);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  return (
    <section className="cx-chat" aria-label="Design assistant">
      <header className="cx-chat-head">
        <span className="cx-chat-title">
          <Sparkles size={15} aria-hidden="true" /> Assistant
        </span>
        <span className="cx-badge" title={llm.enabled ? "Messages go to IntellAte's assistant service." : "Runs in your browser. Nothing you type leaves this device."}>
          {llm.enabled ? <Sparkles size={11} aria-hidden="true" /> : <Cpu size={11} aria-hidden="true" />}
          {llm.enabled ? llm.label : "On this device"}
        </span>
      </header>
      <div className="cx-chat-log" ref={listRef} aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`cx-msg cx-msg-${m.role}`}>
            <p>{m.content}</p>
            {m.directions && (
              <div className="cx-msg-dirs">
                {m.directions.map((slug) => {
                  const d = directionBySlug(slug);
                  return d ? (
                    <button key={slug} type="button" className={`cx-dir-chip${recipe.base === slug ? " is-on" : ""}`} onClick={() => onPickDirection(slug)} aria-pressed={recipe.base === slug}>
                      <strong>{d.title}</strong>
                      <span>{d.blurb}</span>
                    </button>
                  ) : null;
                })}
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="cx-msg cx-msg-assistant cx-typing" aria-label="Assistant is thinking">
            <span />
            <span />
            <span />
          </div>
        )}
      </div>
      <div className="cx-suggest">
        {suggestions.map((s) => (
          <button key={s} type="button" className="sf-chip sf-chip-sm" onClick={() => void ask(s)} disabled={busy}>
            {s}
          </button>
        ))}
      </div>
      <form className="cx-chat-form" onSubmit={submit}>
        <input ref={fileInput} type="file" accept={ACCEPT} multiple hidden onChange={(e) => void attach(e.target.files)} />
        <button type="button" className="cx-attach" onClick={() => fileInput.current?.click()} disabled={busy} aria-label="Attach a video, picture or document" title="Attach a video, picture, PDF or Word document">
          <Paperclip size={17} aria-hidden="true" />
        </button>
        <label htmlFor="cx-ask" className="sr-only">
          Message the assistant
        </label>
        <textarea
          id="cx-ask"
          rows={2}
          value={input}
          maxLength={1200}
          placeholder={started || openedFrom || messages.some((m) => m.role === "user") ? "Ask for a change… (English or اردو)" : "Describe your event…"}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void ask(input);
            }
          }}
        />
        <button type="submit" className="cx-send" disabled={busy || !input.trim()} aria-label="Send">
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}

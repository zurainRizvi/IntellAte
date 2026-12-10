"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, Cpu, Sparkles } from "lucide-react";
import { respondWithRules } from "@/editor/assistant/rules";
import type { AssistantReply, ChatMessage } from "@/editor/assistant/types";
import { directionBySlug } from "@/editor/catalog";
import type { EditorAction } from "@/editor/actions";
import type { Recipe } from "@/editor/recipe";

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
}: {
  recipe: Recipe;
  onReplace: (r: Recipe, directions?: string[]) => void;
  onActions: (a: EditorAction[]) => { notes: string[]; errors: string[] };
  onPickDirection: (slug: string) => void;
  started: boolean;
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

  useEffect(() => {
    fetch("/api/assistant", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { enabled?: boolean; label?: string } | null) => d?.enabled && setLlm({ enabled: true, label: d.label ?? "IntellAte AI" }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function ask(text: string) {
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
          body: JSON.stringify({ messages: history.slice(-12).map(({ role, content: c }) => ({ role, content: c })), recipe }),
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
        <label htmlFor="cx-ask" className="sr-only">
          Message the assistant
        </label>
        <textarea
          id="cx-ask"
          rows={2}
          value={input}
          maxLength={1200}
          placeholder={started || messages.some((m) => m.role === "user") ? "Ask for a change… (English or اردو)" : "Describe your event…"}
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

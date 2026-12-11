"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, Cpu, Paperclip, Sparkles } from "lucide-react";
import { briefKey, type Brief } from "@/editor/assistant/brief";
import { closeLesson, loadLessons, markUsed, noteChange, noteMiss } from "@/editor/assistant/learning";
import { respondToDocument, respondWithRules } from "@/editor/assistant/rules";
import type { AssistantReply, ChatMessage } from "@/editor/assistant/types";
import { directionBySlug } from "@/editor/catalog";
import type { EditorAction } from "@/editor/actions";
import type { Recipe } from "@/editor/recipe";
import { ACCEPT, type UploadMeta } from "./uploads";

type Bubble = ChatMessage & { directions?: string[]; brief?: Brief };

const OPENERS = [
  "A calm navy and silver nikah for Amal and Hadi in Lahore on 15 October",
  "A fun yellow mehndi for Sana & Bilal in Karachi",
  "Daniya's 30th birthday, neon and bold",
  "Grand opening for our company, modern and clean",
];

/**
 * The assistant panel. Everything runs on the visitor's device: no limits, no
 * keys, and nothing they type or attach leaves the browser until they send.
 */
export function AssistantChat({
  recipe,
  onReplace,
  onActions,
  onPickDirection,
  started,
  uploads,
  openedFrom,
  onUndo,
  onRedo,
}: {
  recipe: Recipe;
  onReplace: (r: Recipe, directions?: string[]) => void;
  onActions: (a: EditorAction[]) => { notes: string[]; errors: string[] };
  onPickDirection: (slug: string) => void;
  started: boolean;
  uploads: { items: UploadMeta[]; add: (f: File) => Promise<UploadMeta> };
  openedFrom: string | null;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const [messages, setMessages] = useState<Bubble[]>([
    { role: "assistant", content: "Hi! Tell me about your event: who, what, when, where and the feeling you want. I'll set up the card, and you can change anything after." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(started ? ["Make it more elegant", "Use a dark palette", "Show me other styles"] : OPENERS);
  const listRef = useRef<HTMLDivElement>(null);
  const firstDone = useRef(started);
  const fileInput = useRef<HTMLInputElement>(null);

  // A draft restored on this device (or from a link) is already started: messages edit it.
  useEffect(() => {
    if (started) firstDone.current = true;
  }, [started]);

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
      } else {
        const answer = respondToDocument(meta.name, meta.text ?? "", recipe, { first: !firstDone.current });
        firstDone.current = true;
        if (answer.replace) onReplace(answer.replace, answer.directions);
        if (answer.actions.length) onActions(answer.actions);
        setMessages((m) => [...m, { role: "assistant", content: answer.reply, directions: answer.directions }]);
        if (answer.suggestions.length) setSuggestions(answer.suggestions);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  function ask(text: string) {
    const content = text.trim().slice(0, 1200);
    if (!content || busy) return;
    const history: Bubble[] = [...messages, { role: "user", content }];
    setMessages(history);
    setInput("");
    setBusy(true);

    // A first description rebuilds the whole card; later messages change it.
    const first = !firstDone.current;
    const answer: AssistantReply = respondWithRules(content, recipe, { first, lessons: loadLessons() });
    if (answer.replace) firstDone.current = true;

    // Learning: a miss is remembered; what the visitor does next (a rephrase or a panel change) teaches it.
    closeLesson();
    if (answer.missed) noteMiss(content);
    else noteChange(answer.actions, "chat");
    if (answer.learnedFrom) markUsed(answer.learnedFrom);
    if (answer.undo === "undo") onUndo();
    if (answer.undo === "redo") onRedo();

    let extra = "";
    if (answer.replace) onReplace(answer.replace, answer.directions);
    if (answer.actions.length) {
      const { errors } = onActions(answer.actions);
      if (errors.length) extra = ` (${errors.join(" ")})`;
    }
    setMessages((m) => [...m, { role: "assistant", content: `${answer.reply}${extra}`, directions: answer.directions, brief: answer.brief }]);
    if (answer.suggestions?.length) setSuggestions(answer.suggestions.slice(0, 4));
    setBusy(false);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
  };

  return (
    <section className="cx-chat" aria-label="Design assistant">
      <header className="cx-chat-head">
        <span className="cx-chat-title">
          <Sparkles size={15} aria-hidden="true" /> Assistant
        </span>
        <span className="cx-badge" title="Runs in your browser. Nothing you type leaves this device.">
          <Cpu size={11} aria-hidden="true" />
          On this device
        </span>
      </header>
      <div className="cx-chat-log" ref={listRef} aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`cx-msg cx-msg-${m.role}`}>
            <p>{m.content}</p>
            {m.brief && (
              <Link
                href={`/create/${m.brief.kind}`}
                className="btn btn-primary cx-brief-link"
                style={{ marginTop: "0.6rem", display: "inline-flex", gap: "0.35rem", alignItems: "center" }}
                // The details travel in this tab only, never in the link.
                onClick={() => sessionStorage.setItem(briefKey(m.brief!.kind), JSON.stringify(m.brief!.values))}
              >
                {m.brief.kind === "website" ? "Open the website brief" : "Open the 3D walkthrough brief"} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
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

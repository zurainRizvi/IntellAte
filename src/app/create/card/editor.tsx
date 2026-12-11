"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, Link2, MessageCircle, Redo2, RotateCcw, ShieldCheck, Undo2 } from "lucide-react";
import type { Design } from "@/content/schema";
import { LIVE_MESSAGE } from "@/components/live-card";
import { PhoneFrame } from "@/components/store/primitives";
import { ScaledFrame } from "@/components/store/scaled-frame";
import { rankDirections } from "@/editor/intent";
import { encodeRecipe } from "@/editor/share";
import { AssistantChat } from "./chat";
import { noteChange } from "@/editor/assistant/learning";
import { EventsPanel, LookPanel, MotionPanel, MusicPanel, SendPanel, StartPanel, WordsPanel } from "./panels";
import { MediaPanel } from "./panels-more";
import { useUploads } from "./uploads";
import { useDraft } from "./use-draft";

const TABS = [
  ["start", "Style"],
  ["words", "Words"],
  ["events", "Events"],
  ["look", "Look"],
  ["media", "Media"],
  ["motion", "Layout"],
  ["music", "Music"],
  ["send", "Send"],
] as const;
type Tab = (typeof TABS)[number][0];
type MobileView = "chat" | "phone" | "edit";

export function CardEditor({ designs }: { designs: Design[] }) {
  const uploads = useUploads();
  const d = useDraft(uploads.urls);
  const { recipe, config, report, act, commit } = d;
  // Changes made by hand in a panel teach the assistant what a phrase it missed meant.
  const panelAct = useCallback<typeof act>((a, key) => {
    noteChange(a);
    return act(a, key);
  }, [act]);
  const [tab, setTab] = useState<Tab>("start");
  const [mobile, setMobile] = useState<MobileView>("chat");
  const [replay, setReplay] = useState(0);
  const [copied, setCopied] = useState(false);
  const [suggested, setSuggested] = useState<string[]>([]);
  const frame = useRef<HTMLIFrameElement>(null);
  const frameReady = useRef(false);

  // Send every composed draft to the phone (same origin; the phone re-validates it).
  const post = useCallback(() => {
    if (!frameReady.current) return;
    frame.current?.contentWindow?.postMessage({ type: LIVE_MESSAGE, config }, window.location.origin);
  }, [config]);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if ((e.data as { type?: string })?.type === `${LIVE_MESSAGE}:ready`) {
        frameReady.current = true;
        post();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [post]);
  useEffect(post, [post]);

  // The site header is fixed and its height varies (its nav wraps on phones): size the editor below it.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--cx-top", `${Math.ceil(header.getBoundingClientRect().height)}px`));
    ro.observe(header);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--cx-top");
    };
  }, []);

  // Undo / redo shortcuts (not while typing in a field, where the browser's own undo applies).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) d.redo();
        else d.undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [d]);

  const fallbackSuggested = useMemo(() => rankDirections(recipe.occasion, [], [], false).slice(0, 3).map((x) => x.slug), [recipe.occasion]);

  async function share() {
    const url = `${window.location.origin}/create/card#d=${await encodeRecipe(recipe)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link to come back to your design:", url);
    }
  }

  const legible = report && report.failing.length === 0;
  const chip = legible ? (report.fixed.length ? `Readable · ${report.fixed.length} colour${report.fixed.length > 1 ? "s" : ""} tuned` : "Readable") : "Check colours";

  return (
    <div className={`cx-editor is-${mobile}`}>
      <nav className="cx-mobile-nav" aria-label="Editor views">
        {(
          [
            ["chat", "Assistant", MessageCircle],
            ["phone", "Preview", Eye],
            ["edit", "Edit", Undo2],
          ] as const
        ).map(([id, label, Icon]) => (
          <button key={id} type="button" aria-pressed={mobile === id} onClick={() => setMobile(id)}>
            {id !== "edit" && <Icon size={15} aria-hidden="true" />} {label}
          </button>
        ))}
      </nav>

      <div className="cx-col cx-col-chat">
        <AssistantChat
          recipe={recipe}
          started={d.fromLink || d.resumed}
          onReplace={(r, dirs) => {
            commit(r);
            setSuggested(dirs ?? rankDirections(r.occasion, [], [], false).slice(0, 3).map((x) => x.slug));
          }}
          onActions={(a) => act(a)}
          onPickDirection={(slug) => act([{ type: "setDirection", base: slug }])}
          uploads={uploads}
          openedFrom={d.openedFrom}
          onUndo={d.undo}
          onRedo={d.redo}
        />
      </div>

      <div className="cx-col cx-col-phone">
        <div className="cx-phone-bar">
          <button type="button" className="cx-icon-btn" onClick={d.undo} disabled={!d.canUndo} aria-label="Undo" title="Undo">
            <Undo2 size={16} aria-hidden="true" />
          </button>
          <button type="button" className="cx-icon-btn" onClick={d.redo} disabled={!d.canRedo} aria-label="Redo" title="Redo">
            <Redo2 size={16} aria-hidden="true" />
          </button>
          <span className={`cx-legible${legible ? "" : " is-warn"}`} title={legible ? "Every line passes WCAG contrast checks." : report?.failing.join("\n")}>
            <ShieldCheck size={13} aria-hidden="true" /> {chip}
          </span>
          <button
            type="button"
            className="cx-icon-btn"
            onClick={() => {
              frameReady.current = false;
              setReplay((n) => n + 1);
            }}
            aria-label="Replay the opening"
            title="Replay"
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <button type="button" className="cx-icon-btn" onClick={() => void share()} aria-label="Copy a link to this design" title="Copy link">
            {copied ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
          </button>
        </div>
        <PhoneFrame className="cx-phone">
          <ScaledFrame key={replay} src="/create/preview" title="Live preview of your invitation" frameRef={frame} />
        </PhoneFrame>
        <p className="cx-phone-note" aria-live="polite">
          {copied ? "Link copied. It holds your whole design." : d.fromLink ? "Opened from a shared link. Changes save on this device." : "Changes save on this device as you go."}
        </p>
      </div>

      <div className="cx-col cx-col-panels">
        <div className="cx-tabs" role="tablist" aria-label="Edit">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" id={`cx-tab-${id}`} aria-selected={tab === id} aria-controls="cx-panel" className={id === "send" ? "cx-tab-send" : undefined} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="cx-panel" id="cx-panel" role="tabpanel" aria-labelledby={`cx-tab-${tab}`}>
          {tab === "start" && <StartPanel recipe={recipe} act={panelAct} designs={designs} suggested={suggested.length ? suggested : fallbackSuggested} />}
          {tab === "words" && <WordsPanel recipe={recipe} act={panelAct} config={config} />}
          {tab === "events" && <EventsPanel recipe={recipe} act={panelAct} />}
          {tab === "look" && <LookPanel recipe={recipe} act={panelAct} config={config} />}
          {tab === "media" && <MediaPanel recipe={recipe} act={panelAct} config={config} uploads={uploads} />}
          {tab === "motion" && <MotionPanel recipe={recipe} act={panelAct} config={config} />}
          {tab === "music" && <MusicPanel recipe={recipe} act={panelAct} />}
          {tab === "send" && <SendPanel recipe={recipe} needsFilm={d.needsFilm} uploads={uploads} />}
        </div>
      </div>
    </div>
  );
}

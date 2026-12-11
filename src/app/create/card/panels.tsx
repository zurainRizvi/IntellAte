"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useLeadEvent } from "@/components/tracking/meta-pixel";
import { Check, Pause, Play, Plus, Trash2 } from "lucide-react";
import { cardConfigs } from "@/cards";
import type { Design } from "@/content/schema";
import { DesignCover } from "@/components/store/primitives";
import type { EditorAction } from "@/editor/actions";
import { lessonsForOwner } from "@/editor/assistant/learning";
import { directions, entrances, fontPairs, motifs, musicTracks, namedColours, occasions, scenes } from "@/editor/catalog";
import { defaultVisual, type EventContent, type Recipe } from "@/editor/recipe";
import { encodeRecipe } from "@/editor/share";
import { tones } from "@/editor/wording";
import { fontStack, fontVariableClasses } from "@/engine/noor/fonts";
import type { CardConfig, EventKind, Text } from "@/engine/schema";
import { EveryColour, EveryWord, LayoutGroup, ThemeGenerator } from "./panels-more";
import { submitCreation, type CreateState } from "../actions";
import { useSendFiles, type FileProgress } from "../send-files";
import type { UploadMeta } from "./uploads";

type Act = (a: EditorAction[], key?: string | null) => unknown;
type P = { recipe: Recipe; act: Act };

export function Group({ title, hint, children, aside }: { title: string; hint?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <fieldset className="cx-group">
      <legend>
        {title} {aside}
      </legend>
      {hint && <p className="cx-hint">{hint}</p>}
      {children}
    </fieldset>
  );
}

function Bi({ label, value, onChange, long, max = 600, showUrdu = true }: { label: string; value: Text | undefined; onChange: (t: Text) => void; long?: boolean; max?: number; showUrdu?: boolean }) {
  const v = value ?? { en: "" };
  const Tag = long ? "textarea" : "input";
  return (
    <div className="cx-field">
      <span className="cx-label">{label}</span>
      <Tag aria-label={label} value={v.en} maxLength={max} rows={long ? 3 : undefined} onChange={(e) => onChange({ ...v, en: e.target.value })} />
      {showUrdu && (
        <Tag aria-label={`${label} in Urdu`} dir="rtl" lang="ur" className="cx-urdu" value={v.ur ?? ""} placeholder="اردو" maxLength={max} rows={long ? 3 : undefined} onChange={(e) => onChange({ ...v, ur: e.target.value })} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Start */

export function StartPanel({ recipe, act, designs, suggested }: P & { designs: Design[]; suggested: string[] }) {
  return (
    <>
      <Group title="Occasion">
        <div className="cx-chips">
          {occasions.map((o) => (
            <button key={o.id} type="button" className="sf-chip sf-chip-sm" aria-pressed={recipe.occasion === o.id} onClick={() => act([{ type: "setOccasion", occasion: o.id }])}>
              {o.label}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Direction" hint="Each is a finished IntellAte design. “Use this style” keeps your names and words; “Open as designed” starts from that card exactly, ready to change every detail.">
        <div className="cx-dirs">
          {[...directions]
            .sort((a, b) => Number(suggested.includes(b.slug)) - Number(suggested.includes(a.slug)) || Number(b.occasions.includes(recipe.occasion)) - Number(a.occasions.includes(recipe.occasion)))
            .map((d) => {
              const design = designs.find((x) => x.slug === d.slug);
              return (
                <div key={d.slug} className={`cx-dir${recipe.base === d.slug ? " is-on" : ""}`}>
                  <span className="cx-dir-thumb">{design && <DesignCover design={design} />}</span>
                  <span className="cx-dir-text">
                    <strong>
                      {d.title} {suggested.includes(d.slug) && <em className="cx-tag">Suggested</em>}
                    </strong>
                    <span>{d.blurb}</span>
                    {d.footage && <span className="cx-film">Filmed · studio makes yours</span>}
                    <span className="cx-dir-actions">
                      <button type="button" className="sf-chip sf-chip-sm" aria-pressed={recipe.base === d.slug} onClick={() => act([{ type: "setDirection", base: d.slug }])}>
                        Use this style
                      </button>
                      <button type="button" className="sf-chip sf-chip-sm" onClick={() => act([{ type: "loadCard", slug: d.slug }])} title="Opens the card exactly as designed, with its own words, to change anything">
                        Open as designed
                      </button>
                    </span>
                  </span>
                </div>
              );
            })}
        </div>
      </Group>
    </>
  );
}

/* ------------------------------------------------------------------ Words */

export function WordsPanel({ recipe, act, config }: P & { config: CardConfig }) {
  const ur = recipe.locale.bilingual;
  const text = (field: Extract<EditorAction, { type: "setText" }>["field"]) => (t: Text) => act([{ type: "setText", field, value: { en: t.en || " ", ur: t.ur } }], `text:${field}`);
  return (
    <>
      <Group title="Names" hint={recipe.people.primary.ur ? undefined : "Add the Urdu spelling so the Urdu side reads right."}>
        <Bi label={recipe.occasion === "corporate" ? "Company" : "First name shown"} value={recipe.people.primary} showUrdu={ur} onChange={(t) => act([{ type: "setPeople", primary: { en: t.en || " ", ur: t.ur } }], "people:a")} max={60} />
        {recipe.people.secondary ? (
          <Bi label="Second name shown" value={recipe.people.secondary} showUrdu={ur} onChange={(t) => act([{ type: "setPeople", secondary: { en: t.en || " ", ur: t.ur } }], "people:b")} max={60} />
        ) : (
          recipe.occasion !== "corporate" && (
            <button type="button" className="text-control" onClick={() => act([{ type: "setPeople", secondary: { en: "Second name" } }])}>
              <Plus size={12} aria-hidden="true" /> Add a second name
            </button>
          )
        )}
        <label className="cx-field cx-field-sm">
          <span className="cx-label">Monogram</span>
          <input value={recipe.people.initials} maxLength={4} onChange={(e) => act([{ type: "setPeople", initials: e.target.value.toUpperCase() }], "people:i")} />
        </label>
      </Group>
      <Group
        title="Wording"
        aside={
          <span className="cx-inline-chips">
            {tones.map((t) => (
              <button key={t.id} type="button" className="sf-chip sf-chip-sm" aria-pressed={recipe.tone === t.id} onClick={() => act([{ type: "setTone", tone: t.id }])}>
                {t.label}
              </button>
            ))}
          </span>
        }
        hint="Pick a tone to rewrite everything, then edit any line."
      >
        <Bi label="Who is inviting" value={recipe.host.line} showUrdu={ur} onChange={text("host.line")} />
        <Bi label="Invitation line" value={recipe.host.subline} showUrdu={ur} onChange={text("host.subline")} long />
        <Bi label="Headline" value={recipe.headline} showUrdu={ur} onChange={text("headline")} />
        <Bi label="Greeting" value={recipe.wording.greeting} showUrdu={ur} onChange={text("wording.greeting")} />
        <Bi label="Main message" value={recipe.wording.body} showUrdu={ur} onChange={text("wording.body")} long />
        <Bi label="Farewell title" value={recipe.farewell.title} showUrdu={ur} onChange={text("farewell.title")} />
        <Bi label="Farewell message" value={recipe.farewell.body} showUrdu={ur} onChange={text("farewell.body")} long />
        <Bi label="WhatsApp share message" value={recipe.share ?? config.share.message} showUrdu={ur} onChange={text("share.message")} long />
      </Group>
      <EveryWord recipe={recipe} config={config} act={act} />
    </>
  );
}

/* ----------------------------------------------------------------- Events */

const KINDS: EventKind[] = ["mehndi", "baraat", "waleema", "nikah", "dholki", "engagement", "aqiqah", "birthday", "anniversary", "opening", "handover", "gala"];

export function EventsPanel({ recipe, act }: P) {
  const [kind, setKind] = useState<EventKind>("mehndi");
  const ur = recipe.locale.bilingual;
  const set = (i: number, patch: Partial<EventContent>, key: string) => act([{ type: "setEvent", index: i, patch }], `ev:${i}:${key}`);
  return (
    <>
      {recipe.events.map((e, i) => (
        <Group
          key={e.id + i}
          title={`${i + 1}. ${e.name.en}`}
          aside={
            recipe.events.length > 1 && (
              <button type="button" className="cx-icon-btn" aria-label={`Remove ${e.name.en}`} onClick={() => act([{ type: "removeEvent", index: i }])}>
                <Trash2 size={14} aria-hidden="true" />
              </button>
            )
          }
        >
          <div className="cx-row">
            <label className="cx-field">
              <span className="cx-label">Date</span>
              <input type="date" value={e.date} onChange={(x) => x.target.value && set(i, { date: x.target.value }, "date")} />
            </label>
            <label className="cx-field">
              <span className="cx-label">Time</span>
              <input value={e.time} maxLength={60} onChange={(x) => set(i, { time: x.target.value || " " }, "time")} />
            </label>
          </div>
          <Bi label="Event name" value={e.name} showUrdu={ur} onChange={(t) => set(i, { name: { en: t.en || " ", ur: t.ur } }, "name")} max={80} />
          <Bi label="Subtitle" value={e.subtitle} showUrdu={ur} onChange={(t) => set(i, { subtitle: { en: t.en || " ", ur: t.ur } }, "sub")} max={80} />
          <div className="cx-row">
            <label className="cx-field">
              <span className="cx-label">Venue</span>
              <input value={e.venue} maxLength={120} onChange={(x) => set(i, { venue: x.target.value || " ", mapQuery: `${x.target.value} ${e.city}`.trim() }, "venue")} />
            </label>
            <label className="cx-field">
              <span className="cx-label">Area / hall</span>
              <input value={e.address} maxLength={160} onChange={(x) => set(i, { address: x.target.value }, "addr")} />
            </label>
          </div>
          <label className="cx-field">
            <span className="cx-label">City</span>
            <input value={e.city} maxLength={60} onChange={(x) => set(i, { city: x.target.value || " " }, "city")} />
          </label>
          <Bi label="Dress code" value={e.dressCode} showUrdu={ur} onChange={(t) => set(i, { dressCode: { en: t.en || " ", ur: t.ur } }, "dress")} max={120} />
          <Bi label="Note for guests" value={e.message} showUrdu={ur} onChange={(t) => set(i, { message: { en: t.en || " ", ur: t.ur } }, "msg")} long />
        </Group>
      ))}
      {recipe.events.length < 6 && (
        <div className="cx-add">
          <label className="sr-only" htmlFor="cx-kind">
            Event type
          </label>
          <select id="cx-kind" value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {k === "waleema" ? "walima" : k}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-ghost" onClick={() => act([{ type: "addEvent", kind }])}>
            <Plus size={14} aria-hidden="true" /> Add event
          </button>
        </div>
      )}
      <Group title="Replies">
        <div className="cx-row">
          <label className="cx-field">
            <span className="cx-label">Reply by</span>
            <input type="date" value={recipe.rsvp.deadline} onChange={(e) => e.target.value && act([{ type: "setRsvp", deadline: e.target.value }], "rsvp:d")} />
          </label>
          <label className="cx-field">
            <span className="cx-label">Guests per reply</span>
            <input type="number" min={1} max={20} value={recipe.rsvp.maxGuests} onChange={(e) => act([{ type: "setRsvp", maxGuests: Math.max(1, Math.min(20, Number(e.target.value) || 1)) }], "rsvp:g")} />
          </label>
        </div>
      </Group>
    </>
  );
}

/* ------------------------------------------------------------------- Look */

const quickColours = ["maroon", "crimson", "rose", "blush", "peach", "marigold", "mustard", "emerald", "sage", "teal", "navy", "royal blue", "powder blue", "lilac", "plum", "champagne", "silver", "charcoal"];

export function LookPanel({ recipe, act, config }: P & { config: CardConfig }) {
  const custom = recipe.palette.kind === "custom" ? recipe.palette : null;
  const [colour, setColour] = useState(custom?.color ?? "#B08A3E");
  const [mode, setMode] = useState<"light" | "dark">(custom?.mode ?? "light");
  const pick = (color: string, m = mode) => {
    setColour(color);
    act([{ type: "setPalette", palette: { kind: "custom", color, mode: m } }], "palette:custom");
  };
  const currentDisplay = recipe.fonts?.display ?? cardConfigs[recipe.base]?.look.fonts.display;
  return (
    <>
      <ThemeGenerator recipe={recipe} act={act} />
      <Group title="Palette" hint="Every palette is checked for readability. Text colours are tuned automatically when needed.">
        <div className="cx-swatches">
          <button type="button" className="cx-swatch-btn" aria-pressed={recipe.palette.kind === "base"} onClick={() => act([{ type: "setPalette", palette: { kind: "base" } }])}>
            <Swatch slug={recipe.base} />
            <span>Designer&apos;s own</span>
          </button>
          {directions
            .filter((d) => d.slug !== recipe.base)
            .map((d) => (
              <button key={d.slug} type="button" className="cx-swatch-btn" aria-pressed={recipe.palette.kind === "house" && recipe.palette.slug === d.slug} onClick={() => act([{ type: "setPalette", palette: { kind: "house", slug: d.slug } }])}>
                <Swatch slug={d.slug} />
                <span>{d.title}</span>
              </button>
            ))}
        </div>
      </Group>
      <Group title="Start from one colour">
        <div className="cx-colour-row">
          <label className="cx-colour">
            <span className="sr-only">Pick a colour</span>
            <input type="color" value={colour} onChange={(e) => pick(e.target.value.toUpperCase())} />
          </label>
          <div className="cx-seg" role="radiogroup" aria-label="Page tone">
            {(["light", "dark"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => {
                  setMode(m);
                  pick(colour, m);
                }}
              >
                {m === "light" ? "Light page" : "Dark page"}
              </button>
            ))}
          </div>
        </div>
        <div className="cx-dots">
          {quickColours.map((n) => (
            <button key={n} type="button" title={n} aria-label={n} className={`cx-dot${custom?.color === namedColours[n] ? " is-on" : ""}`} style={{ background: namedColours[n] }} onClick={() => pick(namedColours[n])} />
          ))}
        </div>
      </Group>
      <Group title="Type" hint="One display face for names and titles, one body face for reading.">
        <div className={`cx-fonts ${fontVariableClasses}`}>
          {fontPairs.map((p) => (
            <button key={p.id} type="button" className="cx-font" aria-pressed={currentDisplay === p.display && (recipe.fonts ? recipe.fonts.body === p.body : true)} onClick={() => act([{ type: "setFonts", pair: p.id }])}>
              <span className="cx-font-display" style={{ fontFamily: fontStack(p.display, "display") }}>
                {recipe.people.primary.en.slice(0, 14) || "Aa"}
              </span>
              <span className="cx-font-body" style={{ fontFamily: fontStack(p.body, "body") }}>
                {p.display} · {p.body}
              </span>
            </button>
          ))}
        </div>
      </Group>
      <Group title="Floating motif">
        <div className="cx-chips">
          {motifs.map((m) => (
            <button key={m.id} type="button" className="sf-chip sf-chip-sm" aria-pressed={(recipe.motif ?? cardConfigs[recipe.base]?.look.motif) === m.id} onClick={() => act([{ type: "setMotif", motif: m.id }])}>
              {m.label}
            </button>
          ))}
        </div>
      </Group>
      <EveryColour recipe={recipe} config={config} act={act} />
    </>
  );
}

function Swatch({ slug }: { slug: string }) {
  const c = cardConfigs[slug]?.look.colors;
  if (!c) return null;
  return (
    <span className="cx-swatch" aria-hidden="true">
      <i style={{ background: c.page }} />
      <i style={{ background: c.gold }} />
      <i style={{ background: c.blush }} />
      <i style={{ background: c.ink }} />
    </span>
  );
}

/* ----------------------------------------------------------------- Motion */

export function MotionPanel({ recipe, act, config }: P & { config: CardConfig }) {
  const visual = recipe.visual ?? defaultVisual(recipe.base);
  const base = directions.find((d) => d.slug === recipe.base);
  const entrance = recipe.entrance ?? cardConfigs[recipe.base]?.entrance.kind;
  const sectionLabels: [keyof Recipe["sections"], string][] = [
    ["blessing", "Bismillah & verse page"],
    ["scratch", "Scratch to reveal the date"],
    ["countdown", "Countdown"],
    ["schedule", "Schedule for each event"],
    ["farewell", "Farewell note"],
    ["rsvp", "RSVP form"],
  ];
  return (
    <>
      <Group title="Signature visual" hint="One moment of motion per card.">
        <div className="cx-options">
          {base?.footage && (
            <button type="button" className="cx-option" aria-pressed={visual === "film"} onClick={() => act([{ type: "setVisual", visual: "film" }])}>
              <strong>Film</strong>
              <span>This design&apos;s filmed scenes. The studio makes a fresh film for you.</span>
            </button>
          )}
          {scenes.map((s) => (
            <button key={s.id} type="button" className="cx-option" aria-pressed={visual === s.id} onClick={() => act([{ type: "setVisual", visual: s.id }])}>
              <strong>{s.label}</strong>
              <span>{s.blurb}</span>
            </button>
          ))}
          <button type="button" className="cx-option" aria-pressed={visual === "backdrop"} onClick={() => act([{ type: "setVisual", visual: "backdrop" }])}>
            <strong>Painted background</strong>
            <span>Calm colour, no animation</span>
          </button>
        </div>
      </Group>
      <Group title="How it opens" hint="The gesture guests make to open the card. Tap Replay on the phone to see it.">
        <div className="cx-options">
          {entrances.map((e) => (
            <button key={e.id} type="button" className="cx-option" aria-pressed={entrance === e.id} onClick={() => act([{ type: "setEntrance", entrance: e.id }])}>
              <strong>{e.label}</strong>
              <span>{e.gesture}</span>
            </button>
          ))}
        </div>
      </Group>
      <LayoutGroup recipe={recipe} config={config} act={act} />
      <Group title="Pages">
        {sectionLabels.map(([k, label]) => (
          <label key={k} className="sf-toggle">
            <input type="checkbox" checked={recipe.sections[k]} onChange={(e) => act([{ type: "setSection", section: k, on: e.target.checked }])} />
            <span>{label}</span>
          </label>
        ))}
      </Group>
      <Group title="Language">
        <label className="sf-toggle">
          <input type="checkbox" checked={recipe.locale.bilingual} onChange={(e) => act([{ type: "setLocale", bilingual: e.target.checked, default: e.target.checked ? recipe.locale.default : "en" }])} />
          <span>English & Urdu switch</span>
        </label>
        <label className="sf-toggle">
          <input type="checkbox" checked={recipe.locale.default === "ur"} onChange={(e) => act([{ type: "setLocale", default: e.target.checked ? "ur" : "en" }])} />
          <span>Open in Urdu first</span>
        </label>
      </Group>
    </>
  );
}

/* ------------------------------------------------------------------ Music */

export function MusicPanel({ recipe, act }: P) {
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => audio.current?.pause(), []);
  const toggle = (id: string) => {
    if (playing === id) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    audio.current?.pause();
    const a = new Audio(`/cards/${id}/music.m4a`);
    a.volume = 0.6;
    a.onended = () => setPlaying(null);
    audio.current = a;
    void a.play().then(() => setPlaying(id)).catch(() => setPlaying(null));
  };
  const current = recipe.music ?? recipe.base;
  return (
    <Group title="Background music" hint="Every track is an original IntellAte score. Guests start it with a tap.">
      <div className="cx-tracks">
        <button type="button" className="cx-track" aria-pressed={recipe.music === "off"} onClick={() => act([{ type: "setMusic", music: "off" }])}>
          <span className="cx-track-text">
            <strong>No music</strong>
          </span>
        </button>
        {musicTracks.map((t) => (
          <div key={t.id} className="cx-track" aria-current={recipe.music !== "off" && current === t.id}>
            <button type="button" className="cx-play" aria-label={playing === t.id ? `Pause ${t.label}` : `Play ${t.label}`} onClick={() => toggle(t.id)}>
              {playing === t.id ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            </button>
            <button type="button" className="cx-track-text" onClick={() => act([{ type: "setMusic", music: t.id }])}>
              <strong>
                {t.label} {recipe.music !== "off" && current === t.id && <Check size={13} aria-label="chosen" />}
              </strong>
              <span>{t.mood}</span>
            </button>
          </div>
        ))}
      </div>
    </Group>
  );
}

/* ------------------------------------------------------------------- Send */

export function SendPanel({
  recipe,
  needsFilm,
  uploads,
}: {
  recipe: Recipe;
  needsFilm: boolean;
  uploads: { items: UploadMeta[]; blobFor: (id: string) => Promise<Blob | undefined> };
}) {
  const [state, action, pending] = useActionState<CreateState, FormData>(submitCreation, null);
  useLeadEvent(state?.ok ? state.id : null, "custom card");
  const sendable = uploads.items.map((u) => ({ id: u.id, name: u.name, type: u.type, size: u.size, blob: () => uploads.blobFor(u.id) }));
  const sent = useSendFiles(state?.ok ? state.id : null, state?.ok ? state.uploads : [], sendable);
  const [link, setLink] = useState("");
  useEffect(() => {
    let live = true;
    void encodeRecipe(recipe).then((s) => live && setLink(`${window.location.origin}/create/card#d=${s}`));
    return () => {
      live = false;
    };
  }, [recipe]);
  const names = [recipe.people.primary.en, recipe.people.secondary?.en].filter(Boolean).join(" & ");
  // What the assistant missed and learned on this device travels with the request, to improve it for everyone.
  // Read on the device when the form is sent (it lives in this browser's storage).

  if (state?.ok) {
    return (
      <div className="cx-done" role="status">
        <p className="eyebrow">Request sent</p>
        <h3>Thank you. We&apos;ll be in touch soon.</h3>
        <p>
          Your reference is <strong>{state.id}</strong>. A designer will contact you with a quote and any questions. Nothing has been charged, and your draft stays saved on this device.
        </p>
        <FileProgressList progress={sent.progress} finished={sent.finished} />
      </div>
    );
  }

  return (
    <form
      action={(fd: FormData) => {
        // What the assistant learned on this device, read at the moment of sending.
        fd.set("assistantLessons", JSON.stringify(lessonsForOwner()));
        return action(fd);
      }}
      className="cx-send-form"
    >
      <input type="hidden" name="kind" value="card" />
      <input type="hidden" name="recipe" value={JSON.stringify(recipe)} />
      <input type="hidden" name="draftLink" value={link} />
      <input
        type="hidden"
        name="files"
        value={JSON.stringify(uploads.items.map(({ id, name, kind, size, role, aspects, note }) => ({ id, name, kind, size, ...(role === "reference" ? { role, aspects: aspects ?? [], note: note ?? "" } : {}) })))}
      />
      <div className="cx-quote">
        <p className="eyebrow">Your design</p>
        <p className="cx-quote-title">{names || "Your invitation"}</p>
        <ul>
          <li>{recipe.events.length === 1 ? "1 event" : `${recipe.events.length} events`} · {directions.find((d) => d.slug === recipe.base)?.title} style</li>
          {needsFilm && <li>A fresh film made for you by the studio</li>}
          {(() => {
            const refs = uploads.items.filter((u) => u.role === "reference").length;
            const own = uploads.items.length - refs;
            return (
              <>
                {own > 0 && <li>{own === 1 ? "Your file is" : `Your ${own} files are`} sent with the request</li>}
                {refs > 0 && <li>{refs === 1 ? "1 reference" : `${refs} references`} for the studio to look at (not on the card)</li>}
              </>
            );
          })()}
          <li>Quote on request: we price custom designs by what they include</li>
        </ul>
      </div>
      {recipe.wishes.length > 0 && (
        <Group title="Your wishes for the studio" hint="Things the editor can't make yet. We'll talk them through with you.">
          <ul className="cx-wishes">
            {recipe.wishes.map((w, i) => (
              <li key={i}>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </Group>
      )}
      <Group title="Where can we reach you?" hint="We contact you to confirm details and the quote. Your details are only used for this request.">
        <label className="cx-field">
          <span className="cx-label">Your name</span>
          <input name="contactName" autoComplete="name" required maxLength={120} />
        </label>
        <label className="cx-field">
          <span className="cx-label">WhatsApp / phone</span>
          <input name="contactPhone" type="tel" autoComplete="tel" required maxLength={40} placeholder="03xx xxxxxxx" />
        </label>
        <label className="cx-field">
          <span className="cx-label">Email (optional)</span>
          <input name="contactEmail" type="email" autoComplete="email" maxLength={160} />
        </label>
        <div className="cx-field">
          <span className="cx-label">Best way to reach you</span>
          <div className="cx-seg" role="radiogroup">
            {[
              ["whatsapp", "WhatsApp"],
              ["call", "Call"],
              ["email", "Email"],
            ].map(([v, l]) => (
              <label key={v}>
                <input type="radio" name="preferredChannel" value={v} defaultChecked={v === "whatsapp"} />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </div>
        <NotesWithIdeas />
        <label className="cx-hp" aria-hidden="true">
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </Group>
      {state && !state.ok && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn btn-primary cx-submit" disabled={pending || !link}>
        {pending ? "Sending…" : "Send my design for a quote"}
      </button>
      <p className="cx-hint">Nothing is charged on this website. You&apos;ll hear from us before anything is final.</p>
    </form>
  );
}

export function FileProgressList({ progress, finished }: { progress: FileProgress[]; finished: boolean }) {
  if (!progress.length) return null;
  return (
    <ul className="cx-progress" aria-live="polite">
      {progress.map((p) => (
        <li key={p.name}>
          <span>{p.name}</span>
          {p.error ? <em className="form-error">{p.error}</em> : <progress max={p.total} value={p.done} aria-label={`Sending ${p.name}`} />}
        </li>
      ))}
      {finished && !progress.some((p) => p.error) && <li className="cx-hint">All files sent.</li>}
    </ul>
  );
}

/** Ideas a buyer can tap into their notes: a start, not a menu. */
const NOTE_IDEAS = [
  "A live stream of the nikah",
  "A voice note from family",
  "Our own video",
  "A photo story of how we met",
  "Our song as it opens",
  "A letter from our parents",
  "A 3D walk-through of the venue",
];

function NotesWithIdeas() {
  const [notes, setNotes] = useState("");
  const add = (idea: string) => setNotes((n) => (n.includes(idea) ? n : n.trim() ? `${n.trim()}\n${idea}` : idea));
  return (
    <div className="cx-field">
      <label className="cx-label" htmlFor="cx-notes">Anything else?</label>
      <p className="cx-note-ideas-hint">Tap an idea to add it, or write your own. If you can imagine it, we can build it.</p>
      <div className="cx-note-ideas">
        {NOTE_IDEAS.map((idea) => (
          <button key={idea} type="button" className="cx-note-idea" aria-pressed={notes.includes(idea)} onClick={() => add(idea)}>
            + {idea}
          </button>
        ))}
      </div>
      <textarea id="cx-notes" name="notes" rows={4} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Timings, songs you love, how many guests, anything you dream up…" />
    </div>
  );
}

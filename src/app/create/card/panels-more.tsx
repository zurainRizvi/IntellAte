"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, FileText, Film, ImageIcon, RotateCcw, Shuffle, Trash2, Upload } from "lucide-react";
import type { EditorAction } from "@/editor/actions";
import { directions, entrances, fontPairs, motifs, type Mood } from "@/editor/catalog";
import { oklchToHex } from "@/editor/color";
import { mediaLibrary } from "@/editor/media";
import { colourEntries, textEntries, type TextEntry } from "@/editor/paths";
import type { MediaRef, Recipe } from "@/editor/recipe";
import { defaultLayoutOrder, type CardConfig, type LayoutBlock, type Text } from "@/engine/schema";
import { Group } from "./panels";
import { ACCEPT, KEEP_REMOVED_MS, type UploadMeta } from "./uploads";

type Act = (a: EditorAction[], key?: string | null) => unknown;

/* ------------------------------------------------------------ every word */

/** Texts the Words and Events tabs already edit directly. */
const MANAGED = /^(people\.|host\.(line|subline)$|headline$|wording\.|farewell\.|share\.message$|events\.\d+\.(name|subtitle|dressCode|message)$)/;

export function EveryWord({ recipe, config, act }: { recipe: Recipe; config: CardConfig; act: Act }) {
  const groups = useMemo(() => {
    const m = new Map<string, TextEntry[]>();
    for (const t of textEntries(config)) if (!MANAGED.test(t.path)) m.set(t.group, [...(m.get(t.group) ?? []), t]);
    return [...m.entries()];
  }, [config]);
  const ur = recipe.locale.bilingual;
  const count = Object.keys(recipe.texts).length;
  return (
    <Group
      title="Every other word"
      hint="Schedules, the opening prompt, the family line and everything else on the card. The verse page uses checked text and dates are written for you."
      aside={
        count > 0 && (
          <button type="button" className="text-control" onClick={() => act([{ type: "resetOverrides", what: "texts" }])}>
            <RotateCcw size={12} aria-hidden="true" /> Restore all ({count})
          </button>
        )
      }
    >
      {groups.map(([group, entries]) => (
        <details key={group} className="cx-details">
          <summary>
            {group} <span>{entries.length}</span>
          </summary>
          {entries.map((t) => (
            <TextRow key={t.path} entry={t} changed={t.path in recipe.texts} ur={ur} onChange={(v) => act([{ type: "setTextAt", path: t.path, value: v }], `t:${t.path}`)} />
          ))}
        </details>
      ))}
    </Group>
  );
}

function TextRow({ entry, changed, ur, onChange }: { entry: TextEntry; changed: boolean; ur: boolean; onChange: (v: Text | null) => void }) {
  const long = entry.value.en.length > 60;
  const Tag = long ? "textarea" : "input";
  return (
    <div className="cx-field">
      <span className="cx-label">
        {entry.label}
        {changed && (
          <button type="button" className="cx-mini" onClick={() => onChange(null)}>
            restore
          </button>
        )}
      </span>
      <Tag aria-label={entry.label} value={entry.value.en} rows={long ? 2 : undefined} maxLength={600} onChange={(e) => onChange({ ...entry.value, en: e.target.value || " " })} />
      {ur && (
        <Tag
          aria-label={`${entry.label} in Urdu`}
          dir="rtl"
          lang="ur"
          className="cx-urdu"
          placeholder="اردو"
          value={entry.value.ur ?? ""}
          rows={long ? 2 : undefined}
          maxLength={600}
          onChange={(e) => onChange({ ...entry.value, ur: e.target.value })}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------- every colour */

export function EveryColour({ recipe, config, act }: { recipe: Recipe; config: CardConfig; act: Act }) {
  const groups = useMemo(() => {
    const m = new Map<string, ReturnType<typeof colourEntries>>();
    for (const c of colourEntries(config)) m.set(c.group, [...(m.get(c.group) ?? []), c]);
    return [...m.entries()];
  }, [config]);
  const count = Object.keys(recipe.colors).length;
  return (
    <Group
      title="Every colour"
      hint="Pick any colour on any page. If a pick makes text hard to read, the text colour is tuned so guests can still read it."
      aside={
        count > 0 && (
          <button type="button" className="text-control" onClick={() => act([{ type: "resetOverrides", what: "colors" }])}>
            <RotateCcw size={12} aria-hidden="true" /> Restore all ({count})
          </button>
        )
      }
    >
      {groups.map(([group, entries]) => (
        <details key={group} className="cx-details">
          <summary>
            {group} <span>{entries.length}</span>
          </summary>
          <div className="cx-colour-grid">
            {entries.map((c) => (
              <label key={c.path} className="cx-colour-item" title={c.value}>
                <input
                  type="color"
                  value={c.hex ?? "#888888"}
                  onChange={(e) => act([{ type: "setColourAt", path: c.path, color: e.target.value.toUpperCase() }], `c:${c.path}`)}
                />
                <span style={c.hex ? undefined : { background: c.value }} className={c.hex ? undefined : "cx-gradient"}>
                  {c.label}
                  {!c.hex && <em> (gradient)</em>}
                </span>
                {c.path in recipe.colors && (
                  <button type="button" className="cx-mini" onClick={(e) => {
                      e.preventDefault();
                      act([{ type: "setColourAt", path: c.path, color: null }]);
                    }}>
                    restore
                  </button>
                )}
              </label>
            ))}
          </div>
        </details>
      ))}
    </Group>
  );
}

/* ------------------------------------------------------- theme generator */

const BRIGHT: Mood[] = ["festive", "playful", "bold", "modern"];
const SOFT: Mood[] = ["calm", "elegant", "minimal", "spiritual"];
const MOTIFS_BY_MOOD: Partial<Record<Mood, string[]>> = {
  festive: ["confetti", "stars", "lanterns"],
  playful: ["confetti", "stars", "birds"],
  bold: ["confetti", "stars", "none"],
  modern: ["none", "stars", "confetti"],
  corporate: ["none", "stars"],
  minimal: ["none", "leaves"],
  calm: ["leaves", "birds", "fireflies"],
  romantic: ["petals", "fireflies", "birds"],
  dreamy: ["fireflies", "stars", "petals"],
  elegant: ["petals", "stars", "lanterns"],
  royal: ["lanterns", "petals", "stars"],
  traditional: ["lanterns", "petals"],
  spiritual: ["stars", "lanterns", "leaves"],
  warm: ["lanterns", "fireflies", "petals"],
};
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

/**
 * A fresh colour, type, motif and opening that suit the design's mood: a party
 * stays bright and saturated, a nikah stays calm. Each press is a new variation.
 */
export function ThemeGenerator({ recipe, act }: { recipe: Recipe; act: Act }) {
  const [last, setLast] = useState<string | null>(null);
  const generate = () => {
    const d = directions.find((x) => x.slug === recipe.base);
    const mood = pick<Mood>(d?.moods.length ? d.moods : ["elegant"]);
    const bright = BRIGHT.includes(mood);
    const soft = SOFT.includes(mood);
    const dark = Math.random() < (bright ? 0.6 : d?.tone === "dark" ? 0.7 : 0.35);
    const hue = Math.floor(Math.random() * 360);
    const chroma = bright ? 0.16 + Math.random() * 0.05 : soft ? 0.06 + Math.random() * 0.05 : 0.09 + Math.random() * 0.06;
    const color = oklchToHex({ l: dark ? 0.36 : bright ? 0.6 : 0.55, c: chroma, h: hue });
    const fonts = fontPairs.filter((p) => p.moods.includes(mood) && p.display !== recipe.fonts?.display);
    const pair = pick(fonts.length ? fonts : fontPairs);
    const motifIds = MOTIFS_BY_MOOD[mood] ?? motifs.map((m) => m.id);
    const motif = pick(motifs.filter((m) => motifIds.includes(m.id))).id;
    const entrance = pick(entrances).id;
    act([
      { type: "setPalette", palette: { kind: "custom", color, mode: dark ? "dark" : "light" } },
      { type: "setFonts", pair: pair.id },
      { type: "setMotif", motif },
      { type: "setEntrance", entrance },
    ]);
    setLast(`${mood}, ${dark ? "dark" : "light"} ${color}, ${pair.display}, ${motif === "none" ? "no motif" : motif}`);
  };
  return (
    <Group title="Generate a theme" hint="Press for a fresh colour, type, motif and opening that work together. Undo brings back the last one.">
      <button type="button" className="btn btn-ghost" onClick={generate}>
        <Shuffle size={14} aria-hidden="true" /> Generate a theme
      </button>
      {last && <p className="cx-hint">Made: {last}</p>}
    </Group>
  );
}

/* ----------------------------------------------------------------- layout */

const BLOCK_LABEL: Record<LayoutBlock, string> = {
  blessing: "Bismillah & verse",
  scratch: "Scratch to reveal",
  countdown: "Countdown",
  events: "Events",
  farewell: "Farewell note",
};

export function LayoutGroup({ recipe, config, act }: { recipe: Recipe; config: CardConfig; act: Act }) {
  const order = [...config.layout.order, ...defaultLayoutOrder.filter((b) => !config.layout.order.includes(b))];
  const move = (i: number, d: -1 | 1) => {
    const next = [...order];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    act([{ type: "setLayout", order: next }]);
  };
  return (
    <Group
      title="Layout"
      hint="The card always opens with the entrance and ends with the closing and replies. Arrange the pages in between."
      aside={
        recipe.layout && (
          <button type="button" className="text-control" onClick={() => act([{ type: "resetOverrides", what: "layout" }])}>
            <RotateCcw size={12} aria-hidden="true" /> Design&apos;s own
          </button>
        )
      }
    >
      <ol className="cx-order">
        {order.map((b, i) => (
          <li key={b}>
            <span>{BLOCK_LABEL[b]}</span>
            <button type="button" className="cx-icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${BLOCK_LABEL[b]} up`}>
              <ArrowUp size={14} aria-hidden="true" />
            </button>
            <button type="button" className="cx-icon-btn" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${BLOCK_LABEL[b]} down`}>
              <ArrowDown size={14} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <div className="cx-seg" role="radiogroup" aria-label="Where schedules go">
        {(
          [
            ["after-each", "Schedule after each event"],
            ["together", "All schedules together"],
          ] as const
        ).map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={config.layout.schedules === v} onClick={() => act([{ type: "setLayout", schedules: v }])}>
            {l}
          </button>
        ))}
      </div>
    </Group>
  );
}

/* ------------------------------------------------------------------ media */

type Uploads = {
  items: UploadMeta[];
  removed: UploadMeta[];
  urls: Record<string, string>;
  add: (f: File) => Promise<UploadMeta>;
  update: (id: string, patch: Partial<Pick<UploadMeta, "role" | "aspects" | "note">>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  restore: (id: string) => Promise<void>;
};

const daysLeft = (removedAt: number) => Math.max(1, Math.ceil((removedAt + KEEP_REMOVED_MS - Date.now()) / 86400000));

export function UploadBox({ uploads, onAdded, compact }: { uploads: Uploads; onAdded?: (m: UploadMeta) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const take = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    for (const f of [...files].slice(0, 6)) {
      try {
        onAdded?.(await uploads.add(f));
      } catch (e) {
        setError((e as Error).message);
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  return (
    <div
      className={`cx-drop${compact ? " is-compact" : ""}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void take(e.dataTransfer.files);
      }}
    >
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => void take(e.target.files)} />
      <button type="button" className="btn btn-ghost" onClick={() => input.current?.click()} disabled={busy}>
        <Upload size={14} aria-hidden="true" /> {busy ? "Reading…" : "Add your files"}
      </button>
      {!compact && <p className="cx-hint">Videos (up to 100 MB), pictures, and PDF or Word documents with your details or wording. They stay on this device until you send.</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function MediaPanel({ recipe, config, act, uploads }: { recipe: Recipe; config: CardConfig; act: Act; uploads: Uploads }) {
  const slots: { key: "opening" | "closing" | number; label: string; current?: string; images: boolean }[] = [
    { key: "opening", label: "Opening film", current: config.media.opening?.video, images: false },
    ...config.events.map((e, i) => ({ key: i, label: `${e.name.en} page`, current: e.look.video ?? (e.look.backdrop.includes("url(") ? "picture" : undefined), images: true })),
    { key: "closing", label: "Closing page", current: config.media.closing?.video, images: true },
  ];
  const [slot, setSlot] = useState<(typeof slots)[number]["key"]>("opening");
  const active = slots.find((s) => s.key === slot) ?? slots[0];
  const refFor = (k: (typeof slots)[number]["key"]): MediaRef | undefined => (typeof k === "number" ? recipe.media.events[String(k)] : recipe.media[k]);
  const set = (media: MediaRef | null) => {
    act([{ type: "setMedia", slot: active.key, media }]);
    if (media?.kind === "upload") void uploads.update(media.id, { role: "use" });
  };
  const chosen = refFor(active.key);
  // Every page a file is on, so it can be taken off the card.
  const slotsUsing = (id: string) => slots.map((s) => s.key).filter((k) => {
    const m = refFor(k);
    return m?.kind === "upload" && m.id === id;
  });
  const takeOff = (id: string) => {
    const on = slotsUsing(id);
    if (on.length) act(on.map((k) => ({ type: "setMedia" as const, slot: k, media: null })));
  };
  const toggleReference = (u: UploadMeta) => {
    if (u.role === "reference") void uploads.update(u.id, { role: undefined });
    else {
      takeOff(u.id);
      void uploads.update(u.id, { role: "reference" });
    }
  };
  const mine = uploads.items.filter((u) => u.role !== "reference" && (u.kind === "video" || (active.images && u.kind === "image")));
  const refs = uploads.items.filter((u) => u.role === "reference");
  const docs = uploads.items.filter((u) => u.kind === "doc" && u.role !== "reference");

  return (
    <>
      <Group title="Page" hint="Choose a page, then pick a film from our gallery or one of your own.">
        <div className="cx-chips">
          {slots.map((s) => (
            <button key={String(s.key)} type="button" className="sf-chip sf-chip-sm" aria-pressed={slot === s.key} onClick={() => setSlot(s.key)}>
              {s.label}
              {refFor(s.key) && " •"}
            </button>
          ))}
        </div>
        <div className="cx-row">
          <button type="button" className="cx-option" aria-pressed={!chosen} onClick={() => set(null)}>
            <strong>Style&apos;s own</strong>
            <span>{active.current ? "Uses the design's film or scene" : "Uses the design's scene or background"}</span>
          </button>
          <button type="button" className="cx-option" aria-pressed={chosen?.kind === "none"} onClick={() => set({ kind: "none" })}>
            <strong>No film</strong>
            <span>{active.key === "opening" ? "The animated scene or entrance only" : "A calm painted background"}</span>
          </button>
        </div>
      </Group>

      <Group title="Your files">
        <UploadBox uploads={uploads} />
        {mine.length > 0 && (
          <div className="cx-media-grid">
            {mine.map((u) => {
              const on = chosen?.kind === "upload" && chosen.id === u.id;
              const url = uploads.urls[u.id];
              return (
                <div key={u.id} className={`cx-media${on ? " is-on" : ""}`}>
                  <button type="button" className="cx-media-pick" aria-pressed={on} onClick={() => set({ kind: "upload", id: u.id, name: u.name, type: u.kind === "video" ? "video" : "image" })}>
                    {url &&
                      (u.kind === "video" ? (
                        <video controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} src={url} muted playsInline preload="metadata" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element -- a local blob: preview
                        <img src={url} alt="" />
                      ))}
                    <span>
                      {u.kind === "video" ? <Film size={12} aria-hidden="true" /> : <ImageIcon size={12} aria-hidden="true" />} {u.name}
                    </span>
                  </button>
                  <button type="button" className="cx-media-x" aria-label={`Remove ${u.name}`} onClick={() => { takeOff(u.id); void uploads.remove(u.id); }}>
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                  <button type="button" className="cx-media-ref" aria-pressed={false} onClick={() => toggleReference(u)} title="Keep it for the studio to look at, not on the card">
                    Reference only
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {refs.length > 0 && (
          <div className="cx-refs">
            <p className="cx-hint">
              <strong>References for the studio.</strong> They won&apos;t show on your card; the studio sees them with your request. Say what you like about each one.
            </p>
            {refs.map((u) => {
              const url = uploads.urls[u.id];
              return (
                <div key={u.id} className="cx-ref">
                  {url &&
                    (u.kind === "video" ? (
                      <video controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} src={url} muted playsInline preload="metadata" />
                    ) : u.kind === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a local blob: preview
                      <img src={url} alt="" />
                    ) : null)}
                  {u.kind === "doc" && <FileText size={18} aria-hidden="true" />}
                  <div className="cx-ref-body">
                    <span className="cx-ref-name">{u.name}</span>
                    <label className="sr-only" htmlFor={`ref-note-${u.id}`}>
                      What you like about {u.name}
                    </label>
                    <input
                      id={`ref-note-${u.id}`}
                      className="cx-input"
                      maxLength={280}
                      placeholder="What do you like about it? (the colours, the layout…)"
                      defaultValue={u.note ?? ""}
                      onBlur={(e) => void uploads.update(u.id, { note: e.target.value.trim() || undefined })}
                    />
                    {u.aspects?.length ? <span className="cx-hint">Noted: {u.aspects.filter((a) => a !== "overall").join(", ") || "the overall feel"}</span> : null}
                  </div>
                  <div className="cx-ref-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleReference(u)}>
                      Use on the card
                    </button>
                    <button type="button" className="cx-media-x" aria-label={`Remove ${u.name}`} onClick={() => void uploads.remove(u.id)}>
                      <Trash2 size={12} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {docs.length > 0 && (
          <ul className="cx-docs">
            {docs.map((d) => (
              <li key={d.id}>
                <FileText size={14} aria-hidden="true" /> <span>{d.name}</span>
                {d.role !== "reference" && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void uploads.update(d.id, { role: "reference" })}>
                    Reference only
                  </button>
                )}
                <button type="button" className="cx-media-x" aria-label={`Remove ${d.name}`} onClick={() => void uploads.remove(d.id)}>
                  <Trash2 size={12} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {uploads.removed.length > 0 && (
          <details className="cx-removed">
            <summary>Recently removed ({uploads.removed.length})</summary>
            <p className="cx-hint">Removed files stay on this device for 30 days, then they&apos;re deleted.</p>
            <ul className="cx-docs">
              {uploads.removed.map((d) => (
                <li key={d.id}>
                  <span>{d.name}</span>
                  <span className="cx-hint">{daysLeft(d.removedAt!)} days left</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void uploads.restore(d.id)}>
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Group>

      <Group title="IntellAte film gallery" hint="Every film from our collection. Use any of them on any page.">
        <div className="cx-media-grid">
          {mediaLibrary.map((c) => {
            const on = chosen?.kind === "library" && chosen.id === c.id;
            return (
              <div key={c.id} className={`cx-media${on ? " is-on" : ""}`}>
                <button type="button" className="cx-media-pick" aria-pressed={on} onClick={() => set({ kind: "library", id: c.id })}>
                  {c.poster ? (
                    // eslint-disable-next-line @next/next/no-img-element -- small poster thumbnails, like the rest of the store
                    <img src={c.poster} alt="" loading="lazy" />
                  ) : (
                    <video controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} src={c.video} muted preload="metadata" />
                  )}
                  <span>{c.label}</span>
                </button>
              </div>
            );
          })}
        </div>
      </Group>
    </>
  );
}

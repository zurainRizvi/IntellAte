"use client";

import { useMemo, useRef, useState } from "react";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import { entranceKind, tx, type CardColors, type CardConfig, type EntranceKind } from "@/engine/schema";
import { noorESafar } from "@/cards/noor-e-safar";
import { Entrance } from "./index";
import "./lab.css";

type Palette = { name: string; colors: Partial<CardColors> };

/** Palette overrides applied in memory to test every entrance across looks. */
export const LAB_PALETTES: Record<string, Palette> = {
  ivory: { name: "Ivory & gold", colors: {} },
  crimson: {
    name: "Crimson & gold",
    colors: {
      page: "#F8EDE3",
      pageDeep: "#EBD5C3",
      sand: "#F1E2D3",
      ink: "#3B0D11",
      inkSoft: "#6B2A2E",
      muted: "#8A5A55",
      gold: "#C9A24A",
      goldSoft: "#E6C979",
      blush: "#A3162B",
      blushSoft: "#E3A1A8",
      blushDeep: "#7A0E1E",
    },
  },
  midnight: {
    name: "Midnight & silver",
    colors: {
      page: "#101C34",
      pageDeep: "#0A1326",
      sand: "#16233F",
      ink: "#E8EDF5",
      inkSoft: "#B8C2D3",
      muted: "#8A96AB",
      gold: "#C3CAD6",
      goldSoft: "#E6EAF0",
      blush: "#4A6194",
      blushSoft: "#7D90BA",
      blushDeep: "#24345E",
    },
  },
  marigold: {
    name: "Marigold & emerald",
    colors: {
      page: "#FFF6DF",
      pageDeep: "#F9E3AE",
      sand: "#FBEBC6",
      ink: "#0F3B2E",
      inkSoft: "#2D5A4A",
      muted: "#5E7A6C",
      gold: "#E39B1B",
      goldSoft: "#F6C453",
      blush: "#1F7A5A",
      blushSoft: "#9CD3B8",
      blushDeep: "#0F5640",
    },
  },
  sage: {
    name: "Sage & pearl",
    colors: {
      page: "#F4F5EF",
      pageDeep: "#E1E6D7",
      sand: "#EBEEE3",
      ink: "#2E3A2F",
      inkSoft: "#546253",
      muted: "#7D8A7B",
      gold: "#B3A27A",
      goldSoft: "#DDD3B6",
      blush: "#8FA58A",
      blushSoft: "#C9D6C3",
      blushDeep: "#5F7A5C",
    },
  },
  blush: {
    name: "Blush pink",
    colors: {
      page: "#FFF1F3",
      pageDeep: "#F9D9DF",
      sand: "#FCE6EA",
      ink: "#4A2229",
      inkSoft: "#7A4A52",
      muted: "#A07880",
      gold: "#D4A373",
      goldSoft: "#EBC9A4",
      blush: "#E58FA2",
      blushSoft: "#F7CDD5",
      blushDeep: "#C4627A",
    },
  },
};

/** Per-kind guidance labels, as a real design config would set them. */
const LAB_LABELS: Record<EntranceKind, { en: string; ur: string }> = {
  curtain: { en: "Draw the curtains", ur: "پردے ہٹائیں" },
  seal: { en: "Press & hold to break the seal", ur: "مہر توڑنے کے لیے دبائے رکھیں" },
  jharoka: { en: "Touch & hold to open the jharoka", ur: "جھروکہ کھولنے کے لیے دبائے رکھیں" },
  ribbon: { en: "Pull the ribbon", ur: "ربن کھینچیں" },
  scroll: { en: "Pull down to unroll", ur: "کھولنے کے لیے نیچے کھینچیں" },
  lantern: { en: "Swipe up to release the lantern", ur: "قندیل اڑانے کے لیے اوپر سوائپ کریں" },
  petals: { en: "Tap the bloom", ur: "پھول کو چھوئیں" },
  gate: { en: "Push the doors open", ur: "دروازے کھولیں" },
  starfield: { en: "Rub away the night sky", ur: "رات کا آسمان مٹائیں" },
};

export type LabEvent = { at: number; name: "open" | "done" };

function labConfig(base: CardConfig, key: string, kind: EntranceKind): CardConfig {
  const p = LAB_PALETTES[key] ?? LAB_PALETTES.ivory;
  return {
    ...base,
    look: { ...base.look, colors: { ...base.look.colors, ...p.colors } },
    entrance: { kind, tapLabel: LAB_LABELS[kind] },
  };
}

/** What the guest sees once the entrance is gone (a stand-in for the engine). */
function OpenedCard({ config, locale }: { config: CardConfig; locale: "en" | "ur" }) {
  const c = config.look.colors;
  return (
    <div
      className="ent-lab-opened"
      style={{ background: `linear-gradient(180deg, ${c.page}, ${c.pageDeep})`, color: c.ink }}
      dir={locale === "ur" ? "rtl" : "ltr"}
    >
      <p style={{ color: c.inkSoft }}>{tx(config.host.families, locale)}</p>
      <h2 style={{ color: c.ink }}>
        {tx(config.people.primary, locale)}
        <span style={{ color: c.gold }}> &amp; </span>
        {tx(config.people.secondary, locale)}
      </h2>
      <p style={{ color: c.inkSoft }}>{tx(config.headline, locale)}</p>
      <p className="ent-lab-opened__date" style={{ color: c.gold }}>
        {tx(config.monthYear, locale)}
      </p>
    </div>
  );
}

export function EntranceLab({
  initialKind,
  initialPalette,
  initialLocale,
  initialReduced,
  bare,
}: {
  initialKind: EntranceKind;
  initialPalette: string;
  initialLocale: "en" | "ur";
  initialReduced: boolean;
  bare: boolean;
}) {
  const [kind, setKind] = useState<EntranceKind>(initialKind);
  const [palette, setPalette] = useState(LAB_PALETTES[initialPalette] ? initialPalette : "ivory");
  const [locale, setLocale] = useState<"en" | "ur">(initialLocale);
  const [reduced, setReduced] = useState(initialReduced);
  const [run, setRun] = useState(0);
  const [events, setEvents] = useState<LabEvent[]>([]);
  const t0 = useRef(0);

  const config = useMemo(() => labConfig(noorESafar, palette, kind), [palette, kind]);
  const done = events.some((e) => e.name === "done");
  const opened = events.some((e) => e.name === "open");

  const restart = () => {
    setEvents([]);
    setRun((r) => r + 1);
  };
  const choose = (fn: () => void) => {
    fn();
    restart();
  };

  const onOpen = () => {
    t0.current = performance.now();
    setEvents((ev) => [...ev, { at: 0, name: "open" }]);
  };
  const onDone = () => {
    setEvents((ev) => [...ev, { at: Math.round(performance.now() - t0.current), name: "done" }]);
  };

  const frame = (
    <div className={`ent-lab-frame${bare ? " ent-lab-frame--bare" : ""}`} data-testid="entrance-frame">
      <OpenedCard config={config} locale={locale} />
      <Entrance
        key={`${run}-${kind}-${palette}-${locale}-${reduced}`}
        kind={kind}
        config={config}
        locale={locale}
        reducedMotion={reduced}
        onOpen={onOpen}
        onDone={onDone}
      />
      {done ? (
        <button type="button" className="ent-lab-replay" onClick={restart}>
          Replay
        </button>
      ) : null}
    </div>
  );

  if (bare) return <div className="ent-lab ent-lab--bare">{frame}</div>;

  return (
    <div className="ent-lab">
      <aside className="ent-lab-panel">
        <h1>Entrance lab</h1>
        <p className="ent-lab-note">Noor e Safar config · palette overrides are in memory only.</p>
        <fieldset>
          <legend>Entrance</legend>
          <div className="ent-lab-chips">
            {entranceKind.options.map((k) => (
              <button key={k} type="button" aria-pressed={k === kind} onClick={() => choose(() => setKind(k))}>
                {k}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Palette</legend>
          <div className="ent-lab-chips">
            {Object.entries(LAB_PALETTES).map(([key, p]) => {
              const c = { ...noorESafar.look.colors, ...p.colors };
              return (
                <button key={key} type="button" aria-pressed={key === palette} onClick={() => choose(() => setPalette(key))}>
                  <span className="ent-lab-swatch" style={{ background: `linear-gradient(135deg, ${c.page} 0 50%, ${c.blushDeep} 50% 75%, ${c.gold} 75%)` }} />
                  {p.name}
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>Options</legend>
          <div className="ent-lab-chips">
            <button type="button" aria-pressed={locale === "ur"} onClick={() => choose(() => setLocale(locale === "ur" ? "en" : "ur"))}>
              Urdu
            </button>
            <button type="button" aria-pressed={reduced} onClick={() => choose(() => setReduced(!reduced))}>
              Reduced motion
            </button>
            <button type="button" onClick={restart}>
              Reset
            </button>
          </div>
        </fieldset>
        <p className="ent-lab-status" aria-live="polite">
          {!opened ? "Closed: waiting for the gesture." : null}
          {opened && !done ? "onOpen fired; exit playing…" : null}
          {done
            ? `onOpen ×${events.filter((e) => e.name === "open").length}, onDone after ${events.find((e) => e.name === "done")?.at} ms`
            : null}
        </p>
        <a className="ent-lab-link" href={`?kind=${kind}&palette=${palette}&locale=${locale}${reduced ? "&reduced=1" : ""}&bare=1`}>
          Open bare frame ↗
        </a>
      </aside>
      {frame}
    </div>
  );
}

"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { getCardConfig } from "@/cards";
import type { CardColors, CardConfig, SceneKind } from "@/engine/schema";
import { Scene } from "@/engine/scenes";
import type { SceneProps } from "@/engine/scenes/types";

type Kind = Exclude<SceneKind, "video">;
type Slot = SceneProps["slot"];

/** Each scene, the card it belongs to, and that card's palette from docs/design-brief.md. */
const SCENES: { kind: Kind; card: string; label: string }[] = [
  { kind: "lineart-arch", card: "mehr", label: "Line-art arch · Mehr" },
  { kind: "kaleidoscope", card: "dholak-raat", label: "Kaleidoscope · Dholak Raat" },
  { kind: "sketch-rings", card: "kangan", label: "Sketch rings · Kangan" },
  { kind: "papercut-mobile", card: "pehli-kiran", label: "Paper-cut mobile · Pehli Kiran" },
  { kind: "fireworks", card: "jashn", label: "Fireworks · Jashn" },
  { kind: "sketch-couple", card: "chandi-saal", label: "Sketch couple · Chandi Saal" },
  { kind: "blueprint", card: "northbeam-opening", label: "Blueprint · Northbeam Opening" },
  { kind: "isometric-house", card: "northbeam-handover", label: "Isometric house · Northbeam Handover" },
];

type Pal = Pick<CardColors, "page" | "pageDeep" | "ink" | "inkSoft" | "gold" | "goldSoft" | "blush" | "blushSoft" | "blushDeep">;

/** Brief palettes mapped onto CardColors roles (gold = hero line/metal, blush family = secondary accent). */
const PALETTES: Record<string, { name: string; colors: Pal }> = {
  mehr: {
    name: "Mehr · pearl & gold ink",
    colors: { page: "#FBFAF6", pageDeep: "#EFE9DB", ink: "#1F1B16", inkSoft: "#4F4839", gold: "#A6843F", goldSoft: "#D9C69B", blush: "#B8A6C9", blushSoft: "#E6DDEF", blushDeep: "#7E6A94" },
  },
  "dholak-raat": {
    name: "Dholak Raat · turmeric, fuchsia, truck teal",
    colors: { page: "#FFF8E6", pageDeep: "#FFE9B8", ink: "#2A0F1E", inkSoft: "#5A2A44", gold: "#F2B705", goldSoft: "#FFD46B", blush: "#D61F69", blushSoft: "#FFB3D1", blushDeep: "#0E7C7B" },
  },
  kangan: {
    name: "Kangan · rose gold & champagne",
    colors: { page: "#F7E7DA", pageDeep: "#EED3C2", ink: "#3A1F19", inkSoft: "#63403A", gold: "#B7735E", goldSoft: "#E8C7B0", blush: "#D98C99", blushSoft: "#F6D2D8", blushDeep: "#A8566A" },
  },
  "pehli-kiran": {
    name: "Pehli Kiran · dawn blue & peach",
    colors: { page: "#F7FAFE", pageDeep: "#E6EEF9", ink: "#1B2A40", inkSoft: "#3E5170", gold: "#E9A47A", goldSoft: "#FFD9BE", blush: "#6F96CC", blushSoft: "#CFE2F8", blushDeep: "#3F6BA3" },
  },
  jashn: {
    name: "Jashn · night plum, neon gold, magenta",
    colors: { page: "#14081D", pageDeep: "#0A0410", ink: "#F6EEFA", inkSoft: "#D4C3E0", gold: "#FFC94A", goldSoft: "#FFE29A", blush: "#FF4FA3", blushSoft: "#5A2C78", blushDeep: "#B467E0" },
  },
  "chandi-saal": {
    name: "Chandi Saal · silver, teal, moon",
    colors: { page: "#F3F6F6", pageDeep: "#E2EAEA", ink: "#132424", inkSoft: "#3B4F4F", gold: "#AEB7C2", goldSoft: "#D3DAE1", blush: "#2F6A6A", blushSoft: "#BCD3D3", blushDeep: "#1C4646" },
  },
  "northbeam-opening": {
    name: "Northbeam Opening · blueprint, brass, paper",
    colors: { page: "#F6F5F1", pageDeep: "#E7E4DC", ink: "#0B1730", inkSoft: "#33405A", gold: "#C9A45C", goldSoft: "#E0C68E", blush: "#0F2A5C", blushSoft: "#9DB8E8", blushDeep: "#081B40" },
  },
  "northbeam-handover": {
    name: "Northbeam Handover · concrete & safety orange",
    colors: { page: "#F4F2EE", pageDeep: "#E4DFD7", ink: "#1F1C18", inkSoft: "#49433B", gold: "#E2611B", goldSoft: "#F6A877", blush: "#6B655C", blushSoft: "#CFC6BA", blushDeep: "#3A352F" },
  },
};

function buildConfig(kind: Kind, card: string, palette: string | "card"): CardConfig {
  const base = getCardConfig(card) ?? getCardConfig("mehr");
  if (!base) throw new Error("No card configs registered");
  const override = palette === "card" ? {} : (PALETTES[palette]?.colors ?? {});
  return {
    ...base,
    look: { ...base.look, scene: kind, colors: { ...base.look.colors, ...override } },
  };
}

export function SceneLab({
  initialScene,
  initialSlot,
  initialPalette,
  initialEvent,
  initialReduced,
  initialPlaying,
  bare,
}: {
  initialScene: Kind;
  initialSlot: Slot;
  initialPalette?: string;
  initialEvent: number;
  initialReduced: boolean;
  initialPlaying: boolean;
  bare: boolean;
}) {
  const [kind, setKind] = useState<Kind>(initialScene);
  const [slot, setSlot] = useState<Slot>(initialSlot);
  const [palette, setPalette] = useState<string>(initialPalette ?? "auto");
  const [eventIndex, setEventIndex] = useState(initialEvent);
  const [reduced, setReduced] = useState(initialReduced);
  const [playing, setPlaying] = useState(initialPlaying);
  const [panel, setPanel] = useState(true);
  const [run, setRun] = useState(0);

  const entry = SCENES.find((s) => s.kind === kind) ?? SCENES[0];
  const pal = palette === "auto" ? entry.card : palette;
  const config = useMemo(() => buildConfig(kind, entry.card, pal), [kind, entry.card, pal]);
  const key = `${kind}-${slot}-${eventIndex}-${pal}-${reduced}-${run}`;

  const isEvent = slot === "event";
  const screen: CSSProperties = isEvent
    ? { position: "relative", width: 358, height: 224, borderRadius: 18, overflow: "hidden" }
    : { position: "relative", width: 390, height: 844, overflow: "hidden" };

  const stage = (
    <div style={screen} data-scene-frame>
      <Scene key={key} config={config} slot={slot} eventIndex={eventIndex} playing={playing} reducedMotion={reduced} />
      {slot === "hero" && panel && (
        <div
          style={{
            position: "absolute",
            left: 28,
            right: 28,
            top: "34%",
            height: 250,
            borderRadius: 22,
            background: "color-mix(in srgb, white 55%, transparent)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.5)",
          }}
        />
      )}
    </div>
  );

  if (bare) {
    return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#202020" }}>{stage}</main>;
  }

  const btn: CSSProperties = { padding: "6px 10px", borderRadius: 8, border: "1px solid #bbb", background: "#fff", cursor: "pointer", font: "inherit" };
  const sel: CSSProperties = { ...btn, cursor: "default" };

  return (
    <main style={{ minHeight: "100vh", background: "#1d1d1f", color: "#eee", fontFamily: "system-ui, sans-serif", fontSize: 14 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 12, alignItems: "center", background: "#2a2a2d", color: "#111" }}>
        <select aria-label="Scene" style={sel} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
          {SCENES.map((s) => (
            <option key={s.kind} value={s.kind}>
              {s.label}
            </option>
          ))}
        </select>
        {(["opening", "hero", "event"] as const).map((s) => (
          <button key={s} type="button" style={{ ...btn, background: slot === s ? "#ffd479" : "#fff" }} onClick={() => setSlot(s)}>
            {s}
          </button>
        ))}
        {isEvent && (
          <select aria-label="Event index" style={sel} value={eventIndex} onChange={(e) => setEventIndex(Number(e.target.value))}>
            {[0, 1, 2, 3].map((i) => (
              <option key={i} value={i}>
                event {i}
              </option>
            ))}
          </select>
        )}
        <select aria-label="Palette" style={sel} value={palette} onChange={(e) => setPalette(e.target.value)}>
          <option value="auto">Brief palette for this card</option>
          <option value="card">Card config as shipped</option>
          {Object.entries(PALETTES).map(([k, p]) => (
            <option key={k} value={k}>
              {p.name}
            </option>
          ))}
        </select>
        <button type="button" style={btn} onClick={() => setPlaying((p) => !p)}>
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" style={btn} onClick={() => setRun((r) => r + 1)}>
          Replay
        </button>
        <label style={{ color: "#eee", display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> Reduced motion
        </label>
        {slot === "hero" && (
          <label style={{ color: "#eee", display: "flex", gap: 4, alignItems: "center" }}>
            <input type="checkbox" checked={panel} onChange={(e) => setPanel(e.target.checked)} /> Text panel
          </label>
        )}
      </div>
      <div style={{ display: "grid", placeItems: "center", padding: 16 }}>{stage}</div>
    </main>
  );
}

import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C, Em, Headline, Kicker, Phone, Stage, StatusBar, Steps, Tap, appear, easeOut, p, serif } from "./kit";

/**
 * Chapter 1 · The problem. How invitations usually travel (a PDF, then a photo
 * of a card in a family chat), then the same chat with an IntellAte link.
 * 15 s at 30 fps.
 */

const PH = { x: 830, y: 26, w: 326 };
const SW = PH.w * 0.94; // screen width
const SH = PH.w * 2.05 * 0.94; // screen height (approx)

type Msg = { at: number; h: number; side: "in" | "out"; who?: string; node: React.ReactNode };

const Bubble: React.FC<{ side: "in" | "out"; who?: string; children: React.ReactNode; tight?: boolean }> = ({ side, who, children, tight }) => (
  <div style={{ display: "flex", justifyContent: side === "out" ? "flex-end" : "flex-start", padding: "0 10px" }}>
    <div
      style={{
        maxWidth: "80%",
        background: side === "out" ? C.bubbleOut : C.bubbleIn,
        borderRadius: 12,
        padding: tight ? 4 : "7px 10px",
        fontSize: 13,
        lineHeight: 1.3,
        color: "#e9efe9",
      }}
    >
      {who && <div style={{ fontSize: 11, fontWeight: 600, color: "#7fd6b0", marginBottom: 2, padding: tight ? "3px 6px 0" : 0 }}>{who}</div>}
      {children}
    </div>
  </div>
);

/** A chat that scrolls: each message pushes the earlier ones up. */
const Chat: React.FC<{ title: string; sub: string; msgs: Msg[] }> = ({ title, sub, msgs }) => {
  const f = useCurrentFrame();
  const bottom = SH - 64;
  const nodes: React.ReactNode[] = [];
  let y = bottom;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    const k = easeOut(p(f, m.at, m.at + 8));
    if (k <= 0) continue;
    y -= (m.h + 8) * k;
    nodes.push(
      <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y, opacity: k, transform: `scale(${0.96 + 0.04 * k})`, transformOrigin: m.side === "out" ? "right bottom" : "left bottom" }}>
        <Bubble side={m.side} who={m.who} tight={m.h > 90}>
          {m.node}
        </Bubble>
      </div>,
    );
  }
  return (
    <AbsoluteFill style={{ background: C.chatBg }}>
      <StatusBar />
      <div style={{ position: "absolute", top: 40, left: 0, right: 0, height: 54, display: "flex", alignItems: "center", gap: 10, padding: "0 14px", background: "#141c18", borderBottom: "1px solid rgba(255,255,255,0.05)", zIndex: 5 }}>
        <div style={{ width: 32, height: 32, borderRadius: 99, background: "linear-gradient(135deg,#3b6d5a,#22403a)" }} />
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
          <div style={{ fontSize: 11, color: "rgba(233,239,233,0.55)" }}>{sub}</div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 94, left: 0, right: 0, bottom: 0, overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, top: -94 }}>{nodes}</div>
      </div>
      <div style={{ position: "absolute", left: 10, right: 10, bottom: 12, height: 38, borderRadius: 20, background: "#1a231f", color: "rgba(233,239,233,0.4)", fontSize: 12, display: "flex", alignItems: "center", paddingLeft: 14 }}>Message</div>
    </AbsoluteFill>
  );
};

const PdfBubble: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const dl = p(f, at + 12, at + 40);
  return (
    <div style={{ width: 200, display: "flex", gap: 10, alignItems: "center", padding: "4px 2px" }}>
      <div style={{ width: 38, height: 46, borderRadius: 6, background: "#c9483c", display: "grid", placeItems: "center", fontSize: 10, fontWeight: 700, color: "#fff" }}>PDF</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12.5, fontWeight: 500 }}>invite_final_v3.pdf</div>
        <div style={{ fontSize: 10.5, color: "rgba(233,239,233,0.55)" }}>{dl < 1 ? `Downloading… ${Math.round(dl * 100)}%` : "2.4 MB · 1 page"}</div>
        <div style={{ marginTop: 4, height: 3, borderRadius: 3, background: "rgba(255,255,255,0.12)" }}>
          <div style={{ width: `${dl * 100}%`, height: "100%", borderRadius: 3, background: "#7fd6b0" }} />
        </div>
      </div>
    </div>
  );
};

/** A typical flat invitation image: tiny type, no map, no RSVP. */
const FlatCard: React.FC<{ w: number; blur?: number }> = ({ w, blur = 0 }) => (
  <div style={{ width: w, height: w * 1.35, background: "linear-gradient(160deg,#f4e6cf,#e6cfa8)", borderRadius: 4, padding: w * 0.08, boxSizing: "border-box", position: "relative", filter: blur ? `blur(${blur}px)` : undefined }}>
    <div style={{ position: "absolute", inset: w * 0.04, border: `${Math.max(1, w * 0.012)}px solid #b0864a`, borderRadius: 3 }} />
    <div style={{ textAlign: "center", color: "#6d4a1f", fontFamily: serif, fontSize: w * 0.075, marginTop: w * 0.1 }}>Wedding Ceremony</div>
    {[0.62, 0.5, 0.7, 0.44, 0.58, 0.66, 0.4, 0.52].map((l, i) => (
      <div key={i} style={{ height: w * 0.018, width: `${l * 100}%`, margin: `${w * 0.035}px auto 0`, background: "#8d6a3a", opacity: 0.55, borderRadius: 2 }} />
    ))}
  </div>
);

const Gallery: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 18));
  const tiles = Array.from({ length: 36 }, (_, i) => i);
  const hues = [18, 200, 140, 30, 260, 350, 90, 45, 180, 10, 300, 220];
  return (
    <AbsoluteFill style={{ background: "#000", opacity: k, zIndex: 20 }}>
      <StatusBar />
      <div style={{ position: "absolute", top: 46, left: 14, fontSize: 20, fontWeight: 700 }}>Photos</div>
      <div style={{ position: "absolute", top: 72, left: 14, fontSize: 11, color: C.faint }}>2,341 items</div>
      <div style={{ position: "absolute", top: 96, left: 2, right: 2, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 2, transform: `translateY(${-(1 - k) * 40 - p(f, at + 20, at + 60) * 60}px)` }}>
        {tiles.map((i) =>
          i === 17 ? (
            <div key={i} style={{ aspectRatio: "1", background: "linear-gradient(160deg,#f4e6cf,#e6cfa8)", outline: `2px solid ${C.gold}`, outlineOffset: -2 }} />
          ) : (
            <div key={i} style={{ aspectRatio: "1", background: `linear-gradient(${i * 37}deg, hsl(${hues[i % 12]} 30% ${22 + (i % 5) * 6}%), hsl(${(hues[i % 12] + 40) % 360} 25% ${14 + (i % 3) * 8}%))` }} />
          ),
        )}
      </div>
    </AbsoluteFill>
  );
};

const LinkBubble: React.FC = () => (
  <div style={{ width: 210 }}>
    <Img src={staticFile("media/sitara-poster.jpg")} style={{ width: "100%", height: 118, objectFit: "cover", borderRadius: 9, display: "block" }} />
    <div style={{ padding: "7px 6px 3px" }}>
      <div style={{ fontSize: 12.5, fontWeight: 600 }}>You&rsquo;re invited · Amal &amp; Hadi</div>
      <div style={{ fontSize: 10.5, color: "rgba(233,239,233,0.6)", marginTop: 2 }}>Tap to open your invitation</div>
      <div style={{ fontSize: 10, color: "#7fd6b0", marginTop: 3 }}>intellate.vercel.app</div>
    </div>
  </div>
);

/** The IntellAte card opening inside the phone: poster → play → film → actions. */
const Opened: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 14));
  const playing = f >= at + 26;
  const actions = easeOut(p(f, at + 70, at + 86));
  const names = easeOut(p(f, at + 44, at + 64));
  return (
    <AbsoluteFill style={{ background: "#000", opacity: k, transform: `scale(${0.9 + 0.1 * k})`, zIndex: 20 }}>
      {playing ? (
        <Sequence from={at + 26} layout="none">
          <OffthreadVideo src={staticFile("media/sitara-opening.mp4")} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        </Sequence>
      ) : (
        <Img src={staticFile("media/sitara-poster.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      )}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(0,0,0,0.25), rgba(0,0,0,0) 35%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.75))" }} />
      {!playing && (
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 64, height: 64, margin: -32, borderRadius: 99, background: "rgba(243,236,223,0.92)", display: "grid", placeItems: "center" }}>
          <div style={{ width: 0, height: 0, borderLeft: "18px solid #111", borderTop: "11px solid transparent", borderBottom: "11px solid transparent", marginLeft: 5 }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: SH * 0.56, textAlign: "center", opacity: names, transform: `translateY(${(1 - names) * 12}px)` }}>
        <div style={{ fontSize: 10, letterSpacing: "0.3em", color: C.gold }}>THE NIKAH OF</div>
        <div style={{ fontFamily: serif, fontSize: 34, marginTop: 4 }}>Amal &amp; Hadi</div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Saturday · 6 March · Lahore</div>
      </div>
      <div style={{ position: "absolute", left: 12, right: 12, bottom: 18, display: "flex", gap: 6, opacity: actions, transform: `translateY(${(1 - actions) * 20}px)` }}>
        {["RSVP", "Map", "Calendar"].map((t, i) => (
          <div key={t} style={{ flex: 1, height: 34, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 600, background: i === 0 ? C.ivory : "rgba(255,255,255,0.1)", color: i === 0 ? "#111" : C.ivory, border: i === 0 ? "none" : "1px solid rgba(255,255,255,0.25)" }}>
            {t}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Verdicts: React.FC<{ items: { at: number; text: string; good?: boolean }[]; until: number }> = ({ items, until }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 40 }}>
      {items.map((it) => (
        <div key={it.text} style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 31, ...appear(f, it.at, until) }}>
          <span
            style={{
              width: 38,
              height: 38,
              flex: "none",
              borderRadius: 99,
              display: "grid",
              placeItems: "center",
              fontSize: 20,
              fontWeight: 700,
              background: it.good ? C.gold : "rgba(229,72,77,0.16)",
              color: it.good ? "#111" : "#ff8a8d",
            }}
          >
            {it.good ? "✓" : "✕"}
          </span>
          <span style={{ color: it.good ? C.ivory : C.muted }}>{it.text}</span>
        </div>
      ))}
    </div>
  );
};

export const GlanceFilm: React.FC = () => {
  const f = useCurrentFrame();
  const A = 0;
  const B = 150;
  const Cc = 292;
  const END = 450;

  const pdfMsgs: Msg[] = [
    { at: 4, h: 34, side: "in", who: "Phuppo", node: "Assalam o alaikum everyone" },
    { at: 18, h: 72, side: "in", who: "Uncle Tariq", node: <PdfBubble at={18} /> },
    { at: 70, h: 34, side: "in", who: "Sara", node: "Can't open it on my phone" },
    { at: 84, h: 52, side: "in", who: "Bilal", node: "Forwarded · Jumma Mubarak to all" },
    { at: 98, h: 34, side: "in", who: "Ammi", node: "Who is bringing dessert?" },
    { at: 110, h: 34, side: "out", node: "Which date was it again?" },
    { at: 122, h: 34, side: "in", who: "Hina", node: "Voice message · 0:42" },
    { at: 132, h: 34, side: "in", who: "Phuppo", node: "Haha" },
  ];
  const imgMsgs: Msg[] = [
    { at: B + 6, h: 34, side: "in", who: "Ayesha", node: "Sharing the card" },
    { at: B + 16, h: 182, side: "in", who: "Ayesha", node: <div style={{ padding: 2 }}><FlatCard w={124} /></div> },
  ];
  const linkMsgs: Msg[] = [
    { at: Cc + 4, h: 34, side: "in", who: "Ammi", node: "Here is the invitation" },
    { at: Cc + 14, h: 196, side: "in", who: "Ammi", node: <LinkBubble /> },
  ];

  // Photo scene: open full screen, pinch in, save, lost in the gallery.
  const viewer = easeOut(p(f, B + 46, B + 56));
  const zoom = 1 + easeOut(p(f, B + 62, B + 92)) * 1.7;
  const saved = p(f, B + 98, B + 104) > 0 && f < B + 120;

  return (
    <Stage>
      {/* ---- left column: what's happening ---- */}
      <div style={{ position: "absolute", left: 64, top: 96, width: 720 }}>
        {f < B && (
          <>
            <Kicker style={appear(f, A + 2, B)}>The usual way · 1</Kicker>
            <Headline style={{ marginTop: 16, ...appear(f, A + 6, B) }}>A PDF in the family group.</Headline>
            <Verdicts
              until={B}
              items={[
                { at: A + 40, text: "Download it first" },
                { at: A + 62, text: "Pinch to read the date" },
                { at: A + 104, text: "Buried by lunchtime" },
              ]}
            />
          </>
        )}
        {f >= B && f < Cc && (
          <>
            <Kicker style={appear(f, B + 2, Cc)}>The usual way · 2</Kicker>
            <Headline style={{ marginTop: 16, ...appear(f, B + 6, Cc) }}>A photo of a card.</Headline>
            <Verdicts
              until={Cc}
              items={[
                { at: B + 60, text: "Zoom in to read anything" },
                { at: B + 84, text: "No map, no RSVP, no reminder" },
                { at: B + 118, text: "Lost among 2,341 photos" },
              ]}
            />
          </>
        )}
        {f >= Cc && (
          <>
            <Kicker style={appear(f, Cc + 2, END + 20)}>The IntellAte way</Kicker>
            <Headline style={{ marginTop: 16, ...appear(f, Cc + 6, END + 20) }}>
              One link. <Em>It opens like a film.</Em>
            </Headline>
            <Verdicts
              until={END + 20}
              items={[
                { at: Cc + 64, text: "Film and music on the first tap", good: true },
                { at: Cc + 84, text: "Map, calendar and RSVP inside", good: true },
                { at: Cc + 104, text: "Change details without resending", good: true },
              ]}
            />
          </>
        )}
      </div>

      {/* ---- the phone ---- */}
      <Phone x={PH.x} y={PH.y} w={PH.w}>
        {f < B && <Chat title="Khan Family" sub="46 members" msgs={pdfMsgs} />}
        {f >= B && f < Cc && (
          <>
            <Chat title="Cousins" sub="21 members" msgs={imgMsgs} />
            {viewer > 0 && f < B + 112 && (
              <AbsoluteFill style={{ background: "#000", opacity: viewer, display: "grid", placeItems: "center", zIndex: 20 }}>
                <div style={{ transform: `scale(${zoom})`, transformOrigin: "50% 62%" }}>
                  <FlatCard w={SW * 0.86} blur={(zoom - 1) * 0.9} />
                </div>
                {saved && (
                  <div style={{ position: "absolute", bottom: 40, left: "50%", transform: "translateX(-50%)", padding: "8px 14px", borderRadius: 99, background: "rgba(40,40,40,0.95)", fontSize: 12 }}>Saved to Photos</div>
                )}
              </AbsoluteFill>
            )}
            {f >= B + 112 && <Gallery at={B + 112} />}
            <Tap x={SW * 0.32} y={SH * 0.62} at={B + 44} />
          </>
        )}
        {f >= Cc && (
          <>
            <Chat title="Khan Family" sub="46 members" msgs={linkMsgs} />
            <Tap x={SW * 0.4} y={SH * 0.62} at={Cc + 40} />
            {f >= Cc + 42 && <Opened at={Cc + 42} />}
            <Tap x={SW / 2} y={SH / 2} at={Cc + 66} />
          </>
        )}
      </Phone>

      {/* Pinch fingers over the photo */}
      {f > B + 58 && f < B + 96 && (
        <>
          {[-1, 1].map((d) => {
            const s = easeOut(p(f, B + 62, B + 92));
            return (
              <div
                key={d}
                style={{
                  position: "absolute",
                  left: PH.x + PH.w / 2 + d * (18 + s * 70) - 18,
                  top: PH.y + PH.w * 1.1 + d * (12 + s * 40) - 18,
                  width: 36,
                  height: 36,
                  borderRadius: 99,
                  background: "rgba(255,255,255,0.3)",
                  border: "2px solid rgba(255,255,255,0.8)",
                }}
              />
            );
          })}
        </>
      )}

      <Steps labels={["PDF", "Photo", "IntellAte"]} marks={[A, B, Cc]} />
    </Stage>
  );
};

import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Tap } from "../chapters/kit";
import { rng } from "../timing";
import { C, Film, Pic, easeInOut, easeOut, p, serif, serifItalic } from "./look";

/**
 * What the ideas look like inside an invitation, drawn for a phone screen
 * about 490 × 1000 px. Names, places and messages are made up for the demo.
 */

export const NAMES = "Ayesha & Hamza";

/** The card around a feature: its art blurred behind, names at the top, a gold frame. */
export const CardChrome: React.FC<{ pic: string; title?: string; children: React.ReactNode }> = ({ pic, title = NAMES, children }) => (
  <AbsoluteFill style={{ background: "#0b0a0d" }}>
    <AbsoluteFill style={{ filter: "blur(16px) brightness(0.45)", transform: "scale(1.15)" }}>
      <Pic src={pic} />
    </AbsoluteFill>
    <div style={{ position: "absolute", inset: 14, top: 52, borderRadius: 26, border: "1.5px solid rgba(217,187,120,0.45)" }} />
    <div style={{ position: "absolute", top: 76, left: 0, right: 0, textAlign: "center", fontFamily: serif, fontSize: 30 }}>{title}</div>
    <div style={{ position: "absolute", top: 120, left: "50%", width: 80, height: 1.5, marginLeft: -40, background: C.gold }} />
    {children}
  </AbsoluteFill>
);

const Kick: React.FC<{ children: React.ReactNode; top: number }> = ({ children, top }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", fontSize: 15, letterSpacing: "0.3em", textTransform: "uppercase", color: C.gold }}>{children}</div>
);

/* --------------------------------------------------------------- Live stream */
export const LiveScreen: React.FC = () => {
  const f = useCurrentFrame();
  const viewers = 1180 + Math.floor(easeOut(p(f, 0, 200)) * 230);
  const comments = [
    { at: 30, who: "Phuppo · Toronto", t: "MashaAllah, so beautiful 🤍" },
    { at: 62, who: "Ali · Dubai", t: "Mubarak ho! Watching from the office" },
    { at: 94, who: "Sana · London", t: "The kids are waving at you!" },
    { at: 126, who: "Nana · Karachi", t: "Ameen. Bohat dua 🤲" },
  ];
  const r = rng(3);
  const hearts = Array.from({ length: 14 }, (_, i) => ({ at: 20 + i * 14 + Math.floor(r() * 8), x: 380 + r() * 70 }));
  return (
    <CardChrome pic="sitara-mehndi-poster">
      <Kick top={142}>Nikah · Live</Kick>
      <div style={{ position: "absolute", top: 180, left: 26, right: 26, height: 420, borderRadius: 20, overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
        <Film src="sitara-mehndi" />
        <div style={{ position: "absolute", top: 16, left: 16, display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ padding: "6px 12px", borderRadius: 8, background: C.red, fontSize: 15, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.75 + 0.25 * Math.sin(f / 6) }}>● LIVE</span>
          <span style={{ padding: "6px 12px", borderRadius: 8, background: "rgba(0,0,0,0.55)", fontSize: 15 }}>👁 {viewers.toLocaleString("en")}</span>
        </div>
        {hearts.map((h, i) => {
          const t = p(f, h.at, h.at + 50);
          if (t <= 0 || t >= 1) return null;
          return (
            <div key={i} style={{ position: "absolute", left: h.x + Math.sin(t * 9 + i) * 16, top: 380 - t * 320, fontSize: 30, opacity: 1 - t, transform: `scale(${0.7 + t * 0.6})` }}>
              🤍
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 625, left: 26, right: 26, display: "flex", flexDirection: "column", gap: 12 }}>
        {comments
          .filter((c) => f >= c.at)
          .slice(-3)
          .map((c) => {
            const k = easeOut(p(f, c.at, c.at + 10));
            return (
              <div key={c.at} style={{ padding: "12px 16px", borderRadius: 16, background: "rgba(20,19,24,0.85)", opacity: k, transform: `translateY(${(1 - k) * 20}px)` }}>
                <div style={{ fontSize: 14, color: C.gold, fontWeight: 600 }}>{c.who}</div>
                <div style={{ fontSize: 19, marginTop: 3 }}>{c.t}</div>
              </div>
            );
          })}
      </div>
    </CardChrome>
  );
};

/* --------------------------------------------------------------- Voice note */
export const VoiceScreen: React.FC<{ from?: string; initial?: string; lines?: string[] }> = ({ from = "Nani", initial = "N", lines = ["Jeetay raho, meray bachon.", "May you always be this happy together.", "Meri dua hamesha tumharay saath hai."] }) => {
  const f = useCurrentFrame();
  const play = p(f, 24, 230);
  const r = rng(11);
  const bars = Array.from({ length: 34 }, () => 0.25 + r() * 0.75);
  const line = Math.min(lines.length - 1, Math.floor(p(f, 30, 230) * lines.length));
  return (
    <CardChrome pic="shaam-opening-poster">
      <Kick top={160}>A message from {from}</Kick>
      <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative", width: 200, height: 200 }}>
          {[0, 1, 2].map((i) => {
            const t = ((f / 40 + i / 3) % 1);
            return <div key={i} style={{ position: "absolute", inset: 0, borderRadius: 999, border: `2px solid ${C.gold}`, transform: `scale(${1 + t * 0.6})`, opacity: (1 - t) * 0.6 * (play > 0 && play < 1 ? 1 : 0) }} />;
          })}
          <div style={{ position: "absolute", inset: 0, borderRadius: 999, background: "linear-gradient(140deg,#e8d39b,#a67f3c)", display: "grid", placeItems: "center", fontFamily: serif, fontSize: 96, color: "#2a1d08" }}>{initial}</div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 490, left: 40, right: 40, padding: "22px 22px", borderRadius: 22, background: "rgba(20,19,24,0.88)", display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 54, height: 54, borderRadius: 99, background: C.gold, display: "grid", placeItems: "center", color: "#1a1408", fontSize: 22, flex: "none" }}>{play > 0 && play < 1 ? "❚❚" : "▶"}</div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 3, height: 54 }}>
          {bars.map((b, i) => {
            const on = i / bars.length < play;
            const live = on && Math.abs(i / bars.length - play) < 0.08;
            return <div key={i} style={{ flex: 1, borderRadius: 3, height: `${(b * (live ? 1 + 0.3 * Math.sin(f / 2 + i) : 1)) * 100}%`, background: on ? C.gold : "rgba(243,236,223,0.25)" }} />;
          })}
        </div>
        <div style={{ fontSize: 16, color: C.muted, width: 44 }}>0:{String(Math.round(play * 24)).padStart(2, "0")}</div>
      </div>
      <div style={{ position: "absolute", top: 640, left: 44, right: 44, textAlign: "center", fontFamily: serifItalic, fontStyle: "italic", fontSize: 32, lineHeight: 1.3, opacity: f > 30 ? easeOut(p(f % 1000, 30, 44)) : 0 }}>
        “{lines[line]}”
      </div>
    </CardChrome>
  );
};

/* --------------------------------------------------------------- Your own video */
export const OwnVideoScreen: React.FC = () => {
  const f = useCurrentFrame();
  const prog = p(f, 10, 240);
  return (
    <CardChrome pic="sitara-baraat-poster" title="Our story">
      <div style={{ position: "absolute", top: 160, left: 26, right: 26, bottom: 150, borderRadius: 22, overflow: "hidden" }}>
        <Film src="noor-e-safar-mehndi" />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 160, background: "linear-gradient(transparent, rgba(0,0,0,0.75))" }} />
        <div style={{ position: "absolute", left: 22, bottom: 50, fontFamily: serif, fontSize: 30 }}>Our pre-wedding film</div>
        <div style={{ position: "absolute", left: 22, right: 22, bottom: 28, height: 5, borderRadius: 4, background: "rgba(255,255,255,0.25)" }}>
          <div style={{ width: `${prog * 100}%`, height: "100%", borderRadius: 4, background: C.gold }} />
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 80, left: 0, right: 0, textAlign: "center", fontSize: 18, color: C.muted }}>Plays as guests scroll</div>
    </CardChrome>
  );
};

/* --------------------------------------------------------------- Photo story */
export const PhotoStoryScreen: React.FC = () => {
  const f = useCurrentFrame();
  const photos = [
    { src: "sitara-waleema-poster", cap: "Where it began · 2021", rot: -6 },
    { src: "rang-mahal-mehndi-poster", cap: "The proposal", rot: 5 },
    { src: "gulnar-opening-poster", cap: "Both families, one table", rot: -3 },
  ];
  return (
    <CardChrome pic="rang-mahal-opening-poster" title="How we met">
      {photos.map((ph, i) => {
        const at = 10 + i * 55;
        const k = easeOut(p(f, at, at + 20));
        return (
          <div
            key={ph.src}
            style={{
              position: "absolute",
              left: 62,
              top: 190,
              width: 365,
              padding: "16px 16px 64px",
              background: "#f6efe2",
              borderRadius: 6,
              boxShadow: "0 24px 50px rgba(0,0,0,0.55)",
              opacity: k,
              transform: `translate(${(1 - k) * 260}px, ${i * 26}px) rotate(${ph.rot + (1 - k) * 14}deg)`,
            }}
          >
            <div style={{ position: "relative", height: 400, overflow: "hidden" }}>
              <Pic src={ph.src} style={{ transform: `scale(${1.08 - 0.06 * p(f, at, at + 150)})` }} />
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 18, textAlign: "center", fontFamily: serifItalic, fontStyle: "italic", fontSize: 26, color: "#3b2a12" }}>{ph.cap}</div>
          </div>
        );
      })}
    </CardChrome>
  );
};

/* --------------------------------------------------------------- Your song */
export const SongScreen: React.FC = () => {
  const f = useCurrentFrame();
  const prog = p(f, 0, 260) * 0.6 + 0.12;
  return (
    <CardChrome pic="gulnar-opening-poster">
      <Kick top={160}>Now playing</Kick>
      <div style={{ position: "absolute", top: 220, left: "50%", marginLeft: -170, width: 340, height: 340, borderRadius: 999, background: "radial-gradient(circle, #222 0 22%, #0c0c0c 23% 100%)", boxShadow: "0 30px 70px rgba(0,0,0,0.6)", transform: `rotate(${f * 2.4}deg)` }}>
        {[0.62, 0.74, 0.86].map((r) => (
          <div key={r} style={{ position: "absolute", inset: `${(1 - r) * 50}%`, borderRadius: 999, border: "1px solid rgba(255,255,255,0.06)" }} />
        ))}
        <div style={{ position: "absolute", inset: "33%", borderRadius: 999, overflow: "hidden" }}>
          <Pic src="gulnar-opening-poster" />
        </div>
      </div>
      <div style={{ position: "absolute", top: 600, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontFamily: serif, fontSize: 38 }}>Our song</div>
        <div style={{ fontSize: 18, color: C.muted, marginTop: 6 }}>Sung by Hamza, for Ayesha</div>
      </div>
      <div style={{ position: "absolute", top: 710, left: 50, right: 50 }}>
        <div style={{ height: 5, borderRadius: 4, background: "rgba(255,255,255,0.2)" }}>
          <div style={{ width: `${prog * 100}%`, height: "100%", borderRadius: 4, background: C.gold }} />
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 34, height: 60, alignItems: "flex-end" }}>
          {Array.from({ length: 16 }, (_, i) => (
            <div key={i} style={{ width: 10, borderRadius: 3, background: C.gold, height: 12 + Math.abs(Math.sin(f / 5 + i * 0.9)) * 46 }} />
          ))}
        </div>
      </div>
    </CardChrome>
  );
};

/* --------------------------------------------------------------- A letter from parents */
export const LetterScreen: React.FC = () => {
  const f = useCurrentFrame();
  const lines = ["Our dearest Ayesha,", "the day you were born", "we prayed for this day.", "Today our hearts are full.", "", "With all our love,", "Ammi & Abbu"];
  return (
    <CardChrome pic="sitara-waleema-poster">
      <div style={{ position: "absolute", top: 170, left: 36, right: 36, bottom: 120, borderRadius: 10, background: "linear-gradient(170deg,#f7f0e1,#eadcc0)", boxShadow: "0 30px 60px rgba(0,0,0,0.5)", padding: "54px 40px", color: "#3a2a14" }}>
        {lines.map((l, i) => {
          const at = 14 + i * 22;
          const k = easeInOut(p(f, at, at + 22));
          return (
            <div key={i} style={{ fontFamily: serifItalic, fontStyle: "italic", fontSize: i === lines.length - 1 ? 40 : 31, lineHeight: 1.45, height: l ? undefined : 30, clipPath: `inset(0 ${100 - k * 100}% 0 0)`, color: i === lines.length - 1 ? "#8a6326" : undefined, textAlign: i >= 5 ? "right" : "left" }}>
              {l}
            </div>
          );
        })}
      </div>
    </CardChrome>
  );
};

/* --------------------------------------------------------------- Walk-through 3D */
export const TourScreen: React.FC = () => {
  const f = useCurrentFrame();
  const jx = Math.sin(f / 22) * 22;
  const jy = -Math.abs(Math.cos(f / 30)) * 24;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Film src="lantern-journey" />
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center" }}>
        <span style={{ padding: "8px 18px", borderRadius: 99, background: "rgba(0,0,0,0.5)", fontSize: 16, letterSpacing: "0.2em", color: C.gold }}>WALK IN</span>
      </div>
      <div style={{ position: "absolute", left: 40, bottom: 60, width: 130, height: 130, borderRadius: 99, background: "rgba(255,255,255,0.12)", border: "2px solid rgba(255,255,255,0.35)" }}>
        <div style={{ position: "absolute", left: 40 + jx, top: 40 + jy, width: 50, height: 50, borderRadius: 99, background: "rgba(255,255,255,0.8)" }} />
      </div>
      <div style={{ position: "absolute", right: 40, bottom: 90, fontSize: 16, color: "rgba(255,255,255,0.75)", textAlign: "right" }}>Drag to look around</div>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- Guest-side basics */
export const ScratchScreen: React.FC = () => {
  const f = useCurrentFrame();
  const sc = easeInOut(p(f, 16, 90));
  return (
    <CardChrome pic="sitara-opening-poster">
      <Kick top={300}>Save the date</Kick>
      <div style={{ position: "absolute", top: 360, left: 54, right: 54, height: 190, borderRadius: 22, overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: serif, fontSize: 76, background: "#16130e" }}>13 · 03 · 27</div>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(120deg,#b8954e,#f0dfae,#b8954e)", WebkitMaskImage: `linear-gradient(90deg, transparent ${sc * 115 - 12}%, black ${sc * 115 + 4}%)` }} />
      </div>
      <div style={{ position: "absolute", top: 580, left: 0, right: 0, textAlign: "center", fontSize: 18, color: C.muted }}>Scratch with your finger</div>
      {sc > 0 && sc < 1 && <div style={{ position: "absolute", left: 50 + sc * 370, top: 430 + Math.sin(sc * 20) * 40, width: 46, height: 46, borderRadius: 99, background: "rgba(255,255,255,0.4)", border: "2px solid #fff" }} />}
    </CardChrome>
  );
};

export const MapScreen: React.FC = () => {
  const f = useCurrentFrame();
  const pin = easeOut(p(f, 8, 26));
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 560, background: "#16201c", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: -40, background: "repeating-linear-gradient(32deg,#22302a 0 3px,transparent 3px 70px), repeating-linear-gradient(-58deg,#22302a 0 3px,transparent 3px 96px)", transform: `scale(${1.1 - 0.1 * p(f, 0, 120)})` }} />
        <div style={{ position: "absolute", left: 60, top: 250, width: 360, height: 14, borderRadius: 7, background: "#2f4038", transform: "rotate(-14deg)" }} />
        <svg style={{ position: "absolute", left: 0, top: 0 }} width="490" height="560">
          <path d="M60 520 C 140 420, 200 400, 245 300" stroke={C.gold} strokeWidth="6" fill="none" strokeDasharray="420" strokeDashoffset={420 * (1 - easeInOut(p(f, 20, 70)))} strokeLinecap="round" />
        </svg>
        <div style={{ position: "absolute", left: 222, top: 232 - (1 - pin) * 90, width: 46, height: 46, borderRadius: "50% 50% 50% 0", transform: "rotate(-45deg)", background: C.red, boxShadow: "0 10px 20px rgba(0,0,0,0.4)", opacity: pin }} />
      </div>
      <div style={{ position: "absolute", top: 590, left: 30, right: 30 }}>
        <div style={{ fontFamily: serif, fontSize: 40 }}>Baraat</div>
        <div style={{ fontSize: 20, color: C.muted, marginTop: 8 }}>Saturday 13 March · 7:30 pm</div>
        <div style={{ fontSize: 20, color: C.muted }}>Gulmohar Marquee, Lahore</div>
        <div style={{ display: "flex", gap: 12, marginTop: 30 }}>
          <div style={{ flex: 1, height: 62, borderRadius: 99, background: C.gold, color: "#1a1408", display: "grid", placeItems: "center", fontSize: 20, fontWeight: 600 }}>Directions</div>
          <div style={{ flex: 1, height: 62, borderRadius: 99, border: `1.5px solid ${C.gold}`, display: "grid", placeItems: "center", fontSize: 20 }}>Add to calendar</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const RsvpScreen: React.FC = () => {
  const f = useCurrentFrame();
  const done = f >= 60;
  return (
    <CardChrome pic="noor-e-safar-opening-poster">
      {!done ? (
        <div style={{ position: "absolute", top: 330, left: 50, right: 50, textAlign: "center" }}>
          <div style={{ fontFamily: serif, fontSize: 46 }}>Will you join us?</div>
          <div style={{ marginTop: 40, height: 70, borderRadius: 99, background: C.gold, color: "#1a1408", display: "grid", placeItems: "center", fontSize: 23, fontWeight: 600, transform: `scale(${f > 44 && f < 56 ? 0.95 : 1})` }}>Joyfully attending</div>
          <div style={{ marginTop: 16, height: 70, borderRadius: 99, border: "1.5px solid rgba(243,236,223,0.3)", display: "grid", placeItems: "center", fontSize: 23, color: C.muted }}>Sadly can't come</div>
          <div style={{ marginTop: 26, fontSize: 18, color: C.muted }}>Guests: 2</div>
        </div>
      ) : (
        <div style={{ position: "absolute", top: 330, left: 40, right: 40, textAlign: "center", opacity: easeOut(p(f, 60, 74)), transform: `scale(${0.9 + 0.1 * easeOut(p(f, 60, 74))})` }}>
          <div style={{ fontSize: 90, color: C.gold }}>✓</div>
          <div style={{ fontFamily: serif, fontSize: 46, marginTop: 10 }}>Thank you, Sara!</div>
          <div style={{ fontSize: 21, color: C.muted, marginTop: 12 }}>See you on the 13th.</div>
        </div>
      )}
      <Tap x={245} y={497} at={50} />
    </CardChrome>
  );
};

export const GuestListScreen: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(easeOut(p(f, 6, 110)) * 128);
  const rows = ["Sara + 1 · coming", "Bilal family (4) · coming", "Khala Rubina · coming", "Hamid · can't make it", "Phuppo + 2 · coming", "Usman & Hina · coming"];
  return (
    <AbsoluteFill style={{ background: C.bg, padding: "74px 26px" }}>
      <div style={{ fontFamily: serif, fontSize: 38 }}>Your guest list</div>
      <div style={{ fontSize: 16, color: C.muted, marginTop: 4 }}>Updated live</div>
      <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
        {[["Coming", n, C.green], ["Not coming", Math.round(n / 9), C.red]].map(([l, v, col]) => (
          <div key={l as string} style={{ flex: 1, borderRadius: 18, background: C.panel2, padding: 20 }}>
            <div style={{ fontSize: 56, fontFamily: serif, color: col as string }}>{v as number}</div>
            <div style={{ fontSize: 17, color: C.muted }}>{l as string}</div>
          </div>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={r} style={{ marginTop: 14, padding: "16px 18px", borderRadius: 14, background: C.panel, fontSize: 19, opacity: easeOut(p(f, 16 + i * 12, 28 + i * 12)), transform: `translateX(${(1 - easeOut(p(f, 16 + i * 12, 28 + i * 12))) * 40}px)` }}>
          {r}
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const LanguageScreen: React.FC = () => {
  const f = useCurrentFrame();
  const ur = f > 45;
  const k = easeOut(p(f, ur ? 45 : 0, (ur ? 45 : 0) + 14));
  return (
    <CardChrome pic="sehra-opening-poster" title={ur ? "عائشہ اور حمزہ" : NAMES}>
      <div style={{ position: "absolute", top: 170, left: "50%", marginLeft: -110, width: 220, height: 56, borderRadius: 99, background: "rgba(20,19,24,0.9)", display: "flex", padding: 5 }}>
        <div style={{ position: "absolute", top: 5, left: ur ? 113 : 5, width: 102, height: 46, borderRadius: 99, background: C.gold }} />
        <div style={{ flex: 1, zIndex: 1, display: "grid", placeItems: "center", fontSize: 19, color: ur ? C.ivory : "#1a1408", fontWeight: 600 }}>EN</div>
        <div style={{ flex: 1, zIndex: 1, display: "grid", placeItems: "center", fontSize: 21, color: ur ? "#1a1408" : C.ivory, fontWeight: 600 }}>اردو</div>
      </div>
      <div style={{ position: "absolute", top: 330, left: 40, right: 40, textAlign: "center", opacity: k, direction: ur ? "rtl" : "ltr" }}>
        <div style={{ fontFamily: ur ? undefined : serif, fontSize: ur ? 46 : 48, lineHeight: 1.5 }}>{ur ? "آپ کو ہماری شادی میں مدعو کیا جاتا ہے" : "You are invited to our wedding"}</div>
        <div style={{ fontSize: 24, color: C.muted, marginTop: 24 }}>{ur ? "ہفتہ، ۱۳ مارچ" : "Saturday, 13 March"}</div>
      </div>
      <Tap x={300} y={200} at={42} />
    </CardChrome>
  );
};

/* --------------------------------------------------------------- Ordering */
export const CollectionScreen: React.FC = () => {
  const f = useCurrentFrame();
  const posters = ["sitara-opening-poster", "rang-mahal-opening-poster", "gulnar-opening-poster", "sehra-opening-poster", "shaam-opening-poster", "noor-e-safar-opening-poster"];
  const scroll = easeInOut(p(f, 16, 80)) * 300;
  const open = f >= 108;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {!open ? (
        <>
          <div style={{ position: "absolute", top: 58, left: 20, fontFamily: serif, fontSize: 34 }}>Collection</div>
          <div style={{ position: "absolute", top: 112 - scroll, left: 12, right: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[...posters, ...posters].map((src, i) => (
              <div key={i} style={{ position: "relative", height: 280, borderRadius: 14, overflow: "hidden", outline: i === 5 && f > 90 ? `4px solid ${C.gold}` : undefined }}>
                <Pic src={src} />
              </div>
            ))}
          </div>
          <Tap x={360} y={112 - 300 + 2 * 290 + 140} at={98} />
        </>
      ) : (
        <AbsoluteFill style={{ opacity: easeOut(p(f, 108, 120)) }}>
          <Film src="noor-e-safar-opening" />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export function typed(f: number, at: number, text: string, cps = 1.3) {
  return text.slice(0, Math.max(0, Math.floor((f - at) * cps)));
}

const Field: React.FC<{ label: string; value: string; active?: boolean }> = ({ label, value, active }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontSize: 14, letterSpacing: "0.16em", textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>{label}</div>
    <div style={{ height: 56, borderRadius: 12, background: C.panel2, border: `1.5px solid ${active ? C.gold : C.line}`, display: "flex", alignItems: "center", padding: "0 16px", fontSize: 21 }}>
      {value}
      {active && <span style={{ width: 2, height: 24, background: C.gold, marginLeft: 2 }} />}
    </div>
  </div>
);

export const EditScreen: React.FC = () => {
  const f = useCurrentFrame();
  const n = typed(f, 14, NAMES);
  const d = typed(f, 44, "Saturday, 13 March 2027");
  const v = typed(f, 82, "Gulmohar Marquee, Lahore");
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <div style={{ height: 360, position: "relative", overflow: "hidden" }}>
        <Film src="noor-e-safar-opening" />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,0.05),rgba(0,0,0,0.7))" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, textAlign: "center", fontFamily: serif, fontSize: 44 }}>{n || " "}</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, textAlign: "center", fontSize: 17, color: C.gold }}>{d}</div>
      </div>
      <div style={{ padding: "24px 20px" }}>
        <Field label="Names" value={n} active={f < 44} />
        <Field label="Date" value={d} active={f >= 44 && f < 82} />
        <Field label="Venue" value={v} active={f >= 82 && f < 130} />
        <div style={{ marginTop: 14, height: 62, borderRadius: 99, background: C.gold, color: "#1a1408", display: "grid", placeItems: "center", fontSize: 21, fontWeight: 600, transform: `scale(${f > 142 && f < 152 ? 0.95 : 1})` }}>Send my order</div>
      </div>
      <Tap x={245} y={360 + 24 + 3 * 104 + 14 + 31} at={146} />
    </AbsoluteFill>
  );
};

export const ShareScreen: React.FC = () => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, 20, 34));
  const k2 = easeOut(p(f, 70, 84));
  return (
    <AbsoluteFill style={{ background: C.chatBg }}>
      <div style={{ position: "absolute", top: 46, left: 0, right: 0, height: 80, display: "flex", alignItems: "center", gap: 14, padding: "0 20px", background: "#141c18" }}>
        <div style={{ width: 48, height: 48, borderRadius: 99, background: "linear-gradient(135deg,#3b6d5a,#22403a)" }} />
        <div style={{ fontSize: 22, fontWeight: 600 }}>Family</div>
      </div>
      <div style={{ position: "absolute", right: 16, top: 360, width: 360, borderRadius: 20, overflow: "hidden", background: C.bubbleOut, opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
        <div style={{ position: "relative", height: 260 }}>
          <Pic src="noor-e-safar-opening-poster" />
        </div>
        <div style={{ padding: "14px 18px" }}>
          <div style={{ fontFamily: serif, fontSize: 28 }}>{NAMES}</div>
          <div style={{ fontSize: 17, color: "rgba(233,239,233,0.7)" }}>You're invited · tap to open</div>
          <div style={{ fontSize: 15, color: "#7fd6b0", marginTop: 6 }}>intellate.vercel.app</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 16, top: 760, padding: "12px 18px", borderRadius: 18, background: C.bubbleIn, fontSize: 21, opacity: k2, transform: `translateY(${(1 - k2) * 20}px)` }}>
        <div style={{ fontSize: 15, color: "#7fd6b0", fontWeight: 600 }}>Khala</div>
        Wah! RSVP done 😍
      </div>
    </AbsoluteFill>
  );
};

/** The PDF chat: questions a flat invitation leaves behind. */
export const PdfChatScreen: React.FC = () => {
  const f = useCurrentFrame();
  const msgs = [
    { at: 14, out: true, pdf: true },
    { at: 58, who: "Khala", t: "Which venue is this? 🤔" },
    { at: 92, who: "Bilal", t: "What time does it start?" },
    { at: 126, who: "Phuppo", t: "Can someone send the location?" },
    { at: 160, who: "Sana", t: "Can't open the file on my phone" },
    { at: 194, out: true, t: "Please tell me who is coming 🙏" },
  ];
  const shown = msgs.filter((m) => f >= m.at).slice(-5);
  return (
    <AbsoluteFill style={{ background: C.chatBg }}>
      <div style={{ position: "absolute", top: 46, left: 0, right: 0, height: 80, display: "flex", alignItems: "center", gap: 14, padding: "0 20px", background: "#141c18", zIndex: 2 }}>
        <div style={{ width: 48, height: 48, borderRadius: 99, background: "linear-gradient(135deg,#3b6d5a,#22403a)" }} />
        <div>
          <div style={{ fontSize: 22, fontWeight: 600 }}>Family</div>
          <div style={{ fontSize: 15, color: "rgba(233,239,233,0.55)" }}>48 members</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 60, display: "flex", flexDirection: "column", gap: 14, padding: "0 16px" }}>
        {shown.map((m) => {
          const k = easeOut(p(f, m.at, m.at + 9));
          const dl = p(f, m.at + 10, m.at + 50);
          return (
            <div key={m.at} style={{ display: "flex", justifyContent: m.out ? "flex-end" : "flex-start", opacity: k, transform: `translateY(${(1 - k) * 18}px)` }}>
              <div style={{ maxWidth: "84%", background: m.out ? C.bubbleOut : C.bubbleIn, borderRadius: 18, padding: "12px 16px", fontSize: 22, lineHeight: 1.3 }}>
                {m.who && <div style={{ fontSize: 16, fontWeight: 600, color: "#7fd6b0", marginBottom: 3 }}>{m.who}</div>}
                {m.pdf ? (
                  <div style={{ display: "flex", gap: 14, alignItems: "center", width: 310 }}>
                    <div style={{ width: 56, height: 68, borderRadius: 8, background: "#c9483c", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 700 }}>PDF</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 19, fontWeight: 500 }}>invite_final_v3.pdf</div>
                      <div style={{ fontSize: 15, color: "rgba(233,239,233,0.55)" }}>{dl < 1 ? `Downloading… ${Math.round(dl * 100)}%` : "2.4 MB · 1 page"}</div>
                      <div style={{ marginTop: 6, height: 4, borderRadius: 3, background: "rgba(255,255,255,0.12)" }}>
                        <div style={{ width: `${dl * 100}%`, height: "100%", borderRadius: 3, background: "#7fd6b0" }} />
                      </div>
                    </div>
                  </div>
                ) : (
                  m.t
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

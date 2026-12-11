import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { C, Em, Headline, Kicker, Stage, Steps, appear, easeOut, p, serif } from "./kit";

/**
 * Chapter 4 · Made yours. Edit a design or describe one to the assistant,
 * add anything (photos, video, GIFs, a voice note), order it, and we deliver
 * a live link with a private RSVP list. 23 s at 30 fps.
 */

const S = [0, 135, 270, 420, 525];
const END = 690;
const WIN = { x: 600, y: 40, w: 640, h: 640 };
const ZOOM = 1.12;

const Window: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 18, background: "#121116", boxShadow: "0 40px 90px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.09)", overflow: "hidden" }}>
    <div style={{ height: 44, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", borderBottom: "1px solid rgba(255,255,255,0.07)", background: "#18171d" }}>
      {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
        <span key={c} style={{ width: 11, height: 11, borderRadius: 99, background: c, opacity: 0.85 }} />
      ))}
      <span style={{ marginLeft: 12, fontSize: 14, color: C.muted }}>{title}</span>
    </div>
    <div style={{ position: "relative", height: (WIN.h - 44) / ZOOM, zoom: ZOOM }}>{children}</div>
  </div>
);

const typed = (text: string, f: number, at: number, cps = 1.4) => text.slice(0, Math.max(0, Math.floor((f - at) * cps)));

/** A small card preview, tinted by the chosen palette. */
const MiniCard: React.FC<{ names: string; navy: number; w?: number; generated?: boolean }> = ({ names, navy, w = 210, generated }) => (
  <div style={{ position: "relative", width: w, height: w * 1.72, borderRadius: 16, overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
    {generated ? (
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 50% at 50% 30%, #3a4a72, #121a30 60%, #0a0f1d)" }}>
        {Array.from({ length: 40 }, (_, i) => (
          <span key={i} style={{ position: "absolute", left: `${(i * 37) % 100}%`, top: `${(i * 53) % 70}%`, width: 2, height: 2, borderRadius: 9, background: "#dfe6f5", opacity: 0.4 + ((i * 7) % 5) / 10 }} />
        ))}
        <div style={{ position: "absolute", left: "15%", right: "15%", top: "18%", height: "22%", borderRadius: "50% 50% 0 0", border: "1.5px solid rgba(220,228,245,0.6)" }} />
      </div>
    ) : (
      <Img src={staticFile("media/sitara-mehndi.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
    )}
    <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(20,30,60,${0.55 * navy}), rgba(10,14,30,${0.35 + 0.4 * navy}))`, mixBlendMode: "multiply" }} />
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.7))" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: w * 0.2, textAlign: "center" }}>
      <div style={{ fontSize: w * 0.045, letterSpacing: "0.3em", color: navy > 0.5 ? "#c8d2e8" : C.gold }}>THE NIKAH OF</div>
      <div style={{ fontFamily: serif, fontSize: w * 0.15, marginTop: 4, minHeight: w * 0.17 }}>{names}</div>
      <div style={{ fontSize: w * 0.05, color: C.muted, marginTop: 2 }}>Saturday · 6 March</div>
    </div>
  </div>
);

const Field: React.FC<{ label: string; children: React.ReactNode; focus?: boolean }> = ({ label, children, focus }) => (
  <div style={{ marginBottom: 18 }}>
    <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.faint, marginBottom: 7 }}>{label}</div>
    <div style={{ minHeight: 42, borderRadius: 10, border: `1px solid ${focus ? C.gold : "rgba(255,255,255,0.12)"}`, background: "rgba(255,255,255,0.03)", display: "flex", alignItems: "center", padding: "0 12px", fontSize: 16 }}>{children}</div>
  </div>
);

const Editor: React.FC = () => {
  const f = useCurrentFrame();
  const names = typed("Amal & Hadi", f, 20, 0.6);
  const navy = easeOut(p(f, 78, 92));
  const music = f >= 104;
  return (
    <Window title="Editor · Starlit Nights">
      <div style={{ position: "absolute", left: 28, top: 32 }}>
        <MiniCard names={names || "Your names"} navy={navy} />
      </div>
      <div style={{ position: "absolute", left: 270, right: 26, top: 32 }}>
        <Field label="NAMES" focus={f < 74}>
          {names}
          {f < 74 && <span style={{ width: 2, height: 20, background: C.gold, marginLeft: 2, opacity: Math.floor(f / 10) % 2 }} />}
        </Field>
        <Field label="DATE">Saturday, 6 March 2027</Field>
        <div style={{ fontSize: 12, letterSpacing: "0.14em", color: C.faint, marginBottom: 7 }}>PALETTE</div>
        <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
          {[
            ["#c9a35a", "#5b2a2a"],
            ["#1e2b4d", "#c8d2e8"],
            ["#3c5a46", "#e7d9b8"],
          ].map(([a, b], i) => (
            <div key={i} style={{ width: 54, height: 34, borderRadius: 8, background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)`, outline: (i === 1 ? navy > 0.5 : i === 0 && navy <= 0.5) ? `2px solid ${C.gold}` : "1px solid rgba(255,255,255,0.15)", outlineOffset: 2 }} />
          ))}
        </div>
        <Field label="MUSIC" focus={f >= 100 && f < 124}>
          <span style={{ flex: 1 }}>{music ? "Calm strings · original" : "Festive · original"}</span>
          <span style={{ color: C.gold }}>▶</span>
        </Field>
        <Field label="EVENTS">Nikah · Walima</Field>
      </div>
    </Window>
  );
};

const Assistant: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const prompt = "A calm navy and silver nikah for Amal & Hadi, Lahore, after Jumu'ah";
  const typedPrompt = typed(prompt, f, at + 6, 2.2);
  const sent = f >= at + 44;
  const thinking = f >= at + 48 && f < at + 66;
  const reply = easeOut(p(f, at + 66, at + 80));
  const card = easeOut(p(f, at + 76, at + 96));
  return (
    <Window title="IntellAte Assistant">
      <div style={{ position: "absolute", inset: "20px 22px 80px" }}>
        {sent && (
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <div style={{ maxWidth: "78%", background: "rgba(217,187,120,0.16)", border: "1px solid rgba(217,187,120,0.3)", borderRadius: "16px 16px 4px 16px", padding: "11px 14px", fontSize: 16, lineHeight: 1.4 }}>{prompt}</div>
          </div>
        )}
        {thinking && (
          <div style={{ marginTop: 16, display: "flex", gap: 6 }}>
            {[0, 1, 2].map((i) => (
              <span key={i} style={{ width: 8, height: 8, borderRadius: 9, background: C.muted, opacity: 0.3 + 0.7 * Math.abs(Math.sin((f + i * 5) / 6)) }} />
            ))}
          </div>
        )}
        {reply > 0 && (
          <div style={{ marginTop: 16, display: "flex", gap: 16, alignItems: "flex-start", opacity: reply }}>
            <div style={{ flex: 1, fontSize: 16, lineHeight: 1.45, color: "rgba(243,236,223,0.9)" }}>
              Here&rsquo;s a first draft: navy and silver, a slow starlit opening, and the Nikah set after Jumu&rsquo;ah prayers.
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
                {["Warmer gold", "Add Walima", "Change music"].map((t) => (
                  <span key={t} style={{ fontSize: 13, padding: "6px 11px", borderRadius: 99, border: "1px solid rgba(255,255,255,0.16)" }}>{t}</span>
                ))}
              </div>
            </div>
            <div style={{ opacity: card, transform: `translateY(${(1 - card) * 20}px) scale(${0.94 + 0.06 * card})` }}>
              <MiniCard names="Amal & Hadi" navy={1} w={176} generated />
            </div>
          </div>
        )}
      </div>
      <div style={{ position: "absolute", left: 18, right: 18, bottom: 18, height: 50, borderRadius: 14, border: `1px solid ${sent ? "rgba(255,255,255,0.12)" : C.gold}`, display: "flex", alignItems: "center", padding: "0 14px", fontSize: 15, color: sent ? C.faint : C.ivory }}>
        {sent ? "Ask for any change…" : typedPrompt}
        {!sent && <span style={{ width: 2, height: 20, background: C.gold, marginLeft: 2, opacity: Math.floor(f / 10) % 2 }} />}
      </div>
    </Window>
  );
};

/** Add anything: photos, a video, a GIF and a voice note drop into the card. */
const AddAnything: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const t = f - at;
  const tile = (k: number) => {
    const e = easeOut(p(f, at + 14 + k * 16, at + 30 + k * 16));
    return { opacity: e, transform: `translateY(${(1 - e) * 26}px) scale(${0.94 + 0.06 * e})` };
  };
  const label = (text: string, badge: string) => (
    <div style={{ position: "absolute", left: 10, bottom: 10, right: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 14, fontWeight: 600, textShadow: "0 1px 6px rgba(0,0,0,0.7)" }}>{text}</span>
      <span style={{ fontSize: 10, letterSpacing: "0.14em", fontWeight: 700, background: "rgba(0,0,0,0.55)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 6, padding: "3px 6px" }}>{badge}</span>
    </div>
  );
  const box: React.CSSProperties = { position: "relative", borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)", background: "#1a1920" };
  const zoom = 1.04 + 0.08 * p(f, at, at + 150);
  const hearts = Array.from({ length: 9 }, (_, i) => {
    const y = ((t * (1.6 + (i % 3) * 0.5) + i * 23) % 120) - 10;
    return { x: 8 + ((i * 37) % 84), y: 100 - y, s: 12 + (i % 3) * 6, o: Math.max(0, Math.min(1, (110 - y) / 40)) };
  });
  const prog = easeOut(p(f, at + 84, at + 122));
  return (
    <Window title="Add anything · Amal & Hadi">
      <div style={{ position: "absolute", inset: "18px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr auto", gap: 12 }}>
        <div style={{ ...box, ...tile(0) }}>
          <Img src={staticFile("media/sitara-mehndi.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.65))" }} />
          {label("Your photo story", "PHOTOS")}
        </div>
        <div style={{ ...box, ...tile(1) }}>
          <OffthreadVideo src={staticFile("media/sitara-opening.mp4")} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.65))" }} />
          <div style={{ position: "absolute", left: "50%", top: "42%", width: 40, height: 40, marginLeft: -20, marginTop: -20, borderRadius: 99, background: "rgba(0,0,0,0.45)", border: "1px solid rgba(255,255,255,0.35)", display: "grid", placeItems: "center", fontSize: 14 }}>▶</div>
          {label("A video moment", "VIDEO")}
        </div>
        <div style={{ ...box, ...tile(2), background: "radial-gradient(circle at 50% 40%, #4a2a3a, #1a1218 75%)" }}>
          {hearts.map((h, i) => (
            <span key={i} style={{ position: "absolute", left: `${h.x}%`, top: `${h.y}%`, fontSize: h.s, color: i % 2 ? "#ff8fa8" : C.gold, opacity: h.o, transform: `rotate(${Math.sin((t + i * 9) / 8) * 14}deg)` }}>{i % 3 === 0 ? "✦" : "♥"}</span>
          ))}
          <div style={{ position: "absolute", left: 0, right: 0, top: "30%", textAlign: "center", fontFamily: serif, fontSize: 34, transform: `scale(${1 + Math.sin(t / 5) * 0.05})` }}>Qubool hai!</div>
          {label("A GIF that loops", "GIF")}
        </div>
        <div style={{ ...box, ...tile(3), display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 99, background: C.gold, color: "#111", display: "grid", placeItems: "center", fontSize: 12 }}>▶</div>
            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 3, height: 40 }}>
              {Array.from({ length: 22 }, (_, i) => (
                <span key={i} style={{ flex: 1, borderRadius: 2, background: i < (t / 4) % 22 ? C.gold : "rgba(243,236,223,0.3)", height: `${25 + Math.abs(Math.sin(i * 1.7 + t / 6)) * 70}%` }} />
              ))}
            </div>
          </div>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 10 }}>0:12 · A dua from Nani</div>
          {label("A voice note", "AUDIO")}
        </div>
        <div style={{ gridColumn: "1 / span 2", borderRadius: 14, border: `1.5px dashed ${C.gold}`, padding: "14px 16px", ...appear(f, at + 80) }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}>
            <span>+ Anything you imagine</span>
            <span style={{ color: prog >= 1 ? C.green : C.muted }}>{prog >= 1 ? "Added to your card ✓" : `Uploading ${Math.round(prog * 100)}%`}</span>
          </div>
          <div style={{ marginTop: 10, height: 5, borderRadius: 9, background: "rgba(255,255,255,0.08)" }}>
            <div style={{ width: `${prog * 100}%`, height: "100%", borderRadius: 9, background: prog >= 1 ? C.green : C.gold }} />
          </div>
        </div>
      </div>
    </Window>
  );
};

const Order: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const placed = f >= at + 60;
  const done = easeOut(p(f, at + 62, at + 76));
  return (
    <Window title="Order · Amal & Hadi">
      <div style={{ position: "absolute", inset: "28px 30px" }}>
        <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.faint }}>PACKAGE</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 8 }}>
          <div style={{ fontFamily: serif, fontSize: 40 }}>Three Events</div>
          <div style={{ fontSize: 20 }}>PKR 30,000</div>
        </div>
        <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 13 }}>
          {["Your design, finished by our team", "Your own invitation link", "RSVP with a private response list", "Countdown, map and calendar built in"].map((t, i) => (
            <div key={t} style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 17, ...appear(f, at + 8 + i * 8) }}>
              <span style={{ width: 24, height: 24, borderRadius: 99, background: "rgba(217,187,120,0.18)", color: C.gold, display: "grid", placeItems: "center", fontSize: 13 }}>✓</span>
              {t}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 56, borderRadius: 14, background: placed ? C.green : C.ivory, color: "#111", display: "grid", placeItems: "center", fontSize: 18, fontWeight: 600, transform: `scale(${f >= at + 54 && f < at + 60 ? 0.97 : 1})` }}>
          {placed ? "Order received ✓" : "Place order"}
        </div>
        {done > 0 && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, textAlign: "center", fontSize: 15, color: C.muted, opacity: done }}>We&rsquo;ll take it from here.</div>
        )}
      </div>
    </Window>
  );
};

const Delivered: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const count = (n: number, d: number) => Math.round(n * easeOut(p(f, at + d, at + d + 40)));
  const copied = f >= at + 40;
  const rows = [
    ["S. Khan", "4", "Attending"],
    ["The Mirza family", "6", "Attending"],
    ["A. Siddiqui", "2", "Maybe"],
    ["R. Hussain", "3", "Attending"],
    ["N. Qureshi", "1", "Can't come"],
  ];
  return (
    <Window title="Your invitation is live">
      <div style={{ position: "absolute", inset: "22px 26px" }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ flex: 1, height: 46, borderRadius: 12, border: "1px solid rgba(255,255,255,0.14)", display: "flex", alignItems: "center", padding: "0 14px", fontSize: 16 }}>intellate.vercel.app/i/amal-hadi</div>
          <div style={{ height: 46, padding: "0 18px", borderRadius: 12, background: copied ? C.green : C.gold, color: "#111", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 600 }}>{copied ? "Copied ✓" : "Copy link"}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 26 }}>
          <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.faint }}>RSVP · PRIVATE LIST</div>
          <div style={{ fontSize: 11, color: C.faint, border: "1px solid rgba(255,255,255,0.14)", borderRadius: 99, padding: "3px 9px" }}>Sample</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 12 }}>
          {[
            [count(142, 50), "Attending", C.green],
            [count(9, 56), "Maybe", C.gold],
            [count(6, 62), "Can't come", "#ff8a8d"],
          ].map(([n, l, c]) => (
            <div key={l as string} style={{ borderRadius: 12, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", padding: "12px 14px" }}>
              <div style={{ fontFamily: serif, fontSize: 38, color: c as string, lineHeight: 1 }}>{n}</div>
              <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 14 }}>
          {rows.map(([n, g, s], i) => (
            <div key={n} style={{ display: "flex", justifyContent: "space-between", fontSize: 15, padding: "10px 4px", borderBottom: "1px solid rgba(255,255,255,0.06)", ...appear(f, at + 70 + i * 9) }}>
              <span>{n}</span>
              <span style={{ color: C.muted }}>{g === "1" ? "1 guest" : `${g} guests`}</span>
              <span style={{ width: 96, textAlign: "right", color: s === "Attending" ? C.green : s === "Maybe" ? C.gold : "#ff8a8d" }}>{s}</span>
            </div>
          ))}
        </div>
      </div>
    </Window>
  );
};

export const MadeYoursFilm: React.FC = () => {
  const f = useCurrentFrame();
  const beats = [
    { kicker: "Made yours · 1", title: <>Start from a design. <Em>Make it yours.</Em></>, line: "Names, date, colours, music and events. Change anything." },
    { kicker: "Made yours · 2", title: <>Or just <Em>describe it.</Em></>, line: "Our assistant drafts a card from one sentence." },
    { kicker: "Made yours · 3", title: <>Add <Em>anything.</Em></>, line: "Photos, a video, GIFs, a voice note. If you can imagine it, we build it in." },
    { kicker: "Made yours · 4", title: <>Order it <Em>in a minute.</Em></>, line: "Pick a package. We finish every detail." },
    { kicker: "Made yours · 5", title: <>Just send <Em>the link.</Em></>, line: "We deliver it live, with your private RSVP list. Nothing else to worry about." },
  ];
  const i = S.reduce((acc, s, j) => (f >= s ? j : acc), 0);
  const from = S[i];
  const until = i < S.length - 1 ? S[i + 1] : END + 20;
  const swap = (at: number) => ({ opacity: easeOut(p(f, at, at + 12)), transform: `translateY(${(1 - easeOut(p(f, at, at + 12))) * 16}px)` });
  return (
    <Stage>
      <div style={{ position: "absolute", left: 56, top: 150, width: 500 }}>
        <Kicker style={appear(f, from + 2, until)}>{beats[i].kicker}</Kicker>
        <Headline size={66} style={{ marginTop: 18, ...appear(f, from + 6, until) }}>{beats[i].title}</Headline>
        <div style={{ marginTop: 26, fontSize: 27, lineHeight: 1.35, color: C.muted, ...appear(f, from + 16, until) }}>{beats[i].line}</div>
      </div>
      <AbsoluteFill style={swap(from)}>
        {i === 0 && <Editor />}
        {i === 1 && <Assistant at={S[1]} />}
        {i === 2 && <AddAnything at={S[2]} />}
        {i === 3 && <Order at={S[3]} />}
        {i === 4 && <Delivered at={S[4]} />}
      </AbsoluteFill>
      <Steps labels={["Edit", "Describe", "Add", "Order", "Send"]} marks={S} gap={18} size={16} />
    </Stage>
  );
};

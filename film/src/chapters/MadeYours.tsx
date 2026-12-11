import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { C, Em, Headline, Kicker, Stage, Steps, appear, easeOut, p, serif } from "./kit";

/**
 * Chapter 4 · Made yours. Edit a design or describe one to the assistant,
 * order it, and we deliver a live link with a private RSVP list.
 * 18 s at 30 fps.
 */

const S = [0, 135, 270, 375];
const END = 540;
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
    <Window title="Editor · Sitara">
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

const Order: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const placed = f >= at + 60;
  const done = easeOut(p(f, at + 62, at + 76));
  return (
    <Window title="Order · Amal & Hadi">
      <div style={{ position: "absolute", inset: "28px 30px" }}>
        <div style={{ fontSize: 13, letterSpacing: "0.16em", color: C.faint }}>PACKAGE</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 8 }}>
          <div style={{ fontFamily: serif, fontSize: 40 }}>Classic</div>
          <div style={{ fontSize: 20 }}>PKR 12,000</div>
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
    { kicker: "Made yours · 3", title: <>Order it <Em>in a minute.</Em></>, line: "Pick a package. We finish every detail." },
    { kicker: "Made yours · 4", title: <>Just send <Em>the link.</Em></>, line: "We deliver it live, with your private RSVP list. Nothing else to worry about." },
  ];
  const i = S.reduce((acc, s, j) => (f >= s ? j : acc), 0);
  const from = S[i];
  const until = i < 3 ? S[i + 1] : END + 20;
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
        {i === 2 && <Order at={S[2]} />}
        {i === 3 && <Delivered at={S[3]} />}
      </AbsoluteFill>
      <Steps labels={["Edit", "Describe", "Order", "Send"]} marks={S} />
    </Stage>
  );
};

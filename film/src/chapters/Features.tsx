import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, Em, Headline, Kicker, Phone, Stage, StatusBar, Steps, Tap, appear, easeInOut, easeOut, p, serif } from "./kit";

/**
 * Chapter 3 · For every guest. What a guest can do from one link: watch the
 * countdown, open the venue in maps, save it to the calendar, and get reminded
 * on the day. Generic phone UI, no card shown. 18 s at 30 fps.
 */

const PH = { x: 830, y: 26, w: 326 };
const SW = PH.w * 0.94;
const SH = PH.w * 2.05 * 0.94;
const S = [0, 135, 270, 405];
const END = 540;

const pad = (n: number) => String(n).padStart(2, "0");

const Countdown: React.FC = () => {
  const f = useCurrentFrame();
  const secs = 12 * 86400 + 4 * 3600 + 31 * 60 + 9 - Math.floor(f / 30);
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const urdu = f > 70;
  const tick = 1 - p(f % 30, 0, 8);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 60% at 50% 30%, #2a2218, #0b0a0d 70%)" }}>
      <StatusBar />
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontSize: 12, letterSpacing: "0.34em", color: C.gold }}>{urdu ? "نکاح" : "THE NIKAH"}</div>
        <div style={{ fontFamily: serif, fontSize: 30, marginTop: 8 }}>Saturday, 6 March</div>
        <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>4:00 PM · Lahore</div>
      </div>
      <div style={{ position: "absolute", top: 230, left: 16, right: 16, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
        {[
          [d, urdu ? "دن" : "DAYS"],
          [h, urdu ? "گھنٹے" : "HRS"],
          [m, urdu ? "منٹ" : "MIN"],
          [s, urdu ? "سیکنڈ" : "SEC"],
        ].map(([v, l], i) => (
          <div key={i} style={{ borderRadius: 14, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(217,187,120,0.25)", padding: "14px 0 10px", textAlign: "center" }}>
            <div style={{ fontFamily: serif, fontSize: 40, lineHeight: 1, transform: i === 3 ? `translateY(${-tick * 4}px)` : undefined }}>{pad(v as number)}</div>
            <div style={{ fontSize: 10, letterSpacing: "0.18em", color: C.muted, marginTop: 6 }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 352, left: "50%", transform: "translateX(-50%)", display: "flex", borderRadius: 99, border: "1px solid rgba(255,255,255,0.18)", overflow: "hidden", fontSize: 12 }}>
        <span style={{ padding: "7px 16px", background: urdu ? "transparent" : C.ivory, color: urdu ? C.ivory : "#111" }}>English</span>
        <span style={{ padding: "7px 16px", background: urdu ? C.ivory : "transparent", color: urdu ? "#111" : C.ivory }}>اردو</span>
      </div>
      <div style={{ position: "absolute", left: 16, right: 16, bottom: 24, display: "flex", gap: 8 }}>
        {["Venue", "Calendar", "RSVP"].map((t) => (
          <div key={t} style={{ flex: 1, height: 40, borderRadius: 12, display: "grid", placeItems: "center", fontSize: 13, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.14)" }}>
            {t}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const MapScreen: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 14));
  const route = easeInOut(p(f, at + 16, at + 60));
  const pin = p(f, at + 8, at + 22);
  const bounce = pin < 1 ? -(1 - pin) * 60 : 0;
  const sheet = easeOut(p(f, at + 50, at + 66));
  const path = "M60 560 L60 470 L150 470 L150 330 L240 330 L240 210";
  return (
    <AbsoluteFill style={{ background: "#e9e4da", opacity: k, transform: `scale(${1.05 - 0.05 * k})`, zIndex: 20 }}>
      <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
        <rect x="170" y="380" width="110" height="80" rx="6" fill="#cfe0c4" />
        <rect x="20" y="150" width="90" height="120" rx="6" fill="#cfe0c4" />
        <path d="M0 610 C120 560 200 640 330 600" stroke="#b8d3e6" strokeWidth="26" fill="none" />
        {[60, 150, 240].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2={SH} stroke="#fff" strokeWidth="12" />
        ))}
        {[110, 210, 330, 470].map((y) => (
          <line key={y} x1="0" y1={y} x2={SW} y2={y} stroke="#fff" strokeWidth="12" />
        ))}
        <path d={path} stroke="#2f7cf6" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - route} />
        <circle cx="60" cy="560" r="9" fill="#2f7cf6" stroke="#fff" strokeWidth="3" />
      </svg>
      <div style={{ position: "absolute", left: 240 - 16, top: 210 - 40 + bounce, width: 32, height: 40 }}>
        <svg width="32" height="40" viewBox="0 0 24 30">
          <path d="M12 29s-10-9.5-10-17a10 10 0 0 1 20 0c0 7.5-10 17-10 17z" fill="#e5484d" />
          <circle cx="12" cy="12" r="4" fill="#fff" />
        </svg>
      </div>
      <StatusBar color="#222" />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, background: "#fff", borderRadius: "20px 20px 0 0", padding: "16px 18px", color: "#111", transform: `translateY(${(1 - sheet) * 160}px)`, boxShadow: "0 -8px 30px rgba(0,0,0,0.15)" }}>
        <div style={{ fontSize: 18, fontWeight: 600 }}>Gulmohar Hall</div>
        <div style={{ fontSize: 13, color: "#555", marginTop: 4 }}>18 min · 7.2 km · fastest route</div>
        <div style={{ marginTop: 14, height: 42, borderRadius: 12, background: "#2f7cf6", color: "#fff", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 600 }}>Start</div>
      </div>
    </AbsoluteFill>
  );
};

const CalendarScreen: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const sheet = easeOut(p(f, at, at + 14));
  const added = f >= at + 44;
  const month = easeOut(p(f, at + 48, at + 62));
  const days = Array.from({ length: 35 }, (_, i) => i - 0); // March 2027 starts Monday
  return (
    <AbsoluteFill style={{ zIndex: 20 }}>
      <AbsoluteFill style={{ background: "#0b0a0d", opacity: sheet * 0.6 }} />
      {!added || month < 1 ? (
        <div style={{ position: "absolute", left: 10, right: 10, bottom: 12, borderRadius: 18, background: "#1d1c22", padding: 18, transform: `translateY(${(1 - sheet) * 300}px)`, opacity: 1 - month }}>
          <div style={{ fontSize: 12, color: C.muted, letterSpacing: "0.1em" }}>ADD TO CALENDAR</div>
          <div style={{ fontSize: 20, fontWeight: 600, marginTop: 8 }}>Nikah · Amal &amp; Hadi</div>
          {[
            ["Date", "Sat, 6 Mar 2027"],
            ["Time", "4:00 – 7:00 PM"],
            ["Where", "Gulmohar Hall, Lahore"],
            ["Alert", "1 hour before"],
          ].map(([a, b]) => (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
              <span style={{ color: C.muted }}>{a}</span>
              <span>{b}</span>
            </div>
          ))}
          <div style={{ marginTop: 14, height: 42, borderRadius: 12, background: added ? C.green : C.gold, color: "#111", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 600 }}>{added ? "Added ✓" : "Add"}</div>
        </div>
      ) : null}
      {month > 0 && (
        <AbsoluteFill style={{ background: "#0e0d11", opacity: month }}>
          <StatusBar />
          <div style={{ position: "absolute", top: 56, left: 18, fontSize: 26, fontWeight: 700 }}>March 2027</div>
          <div style={{ position: "absolute", top: 104, left: 10, right: 10, display: "grid", gridTemplateColumns: "repeat(7,1fr)", rowGap: 10, textAlign: "center", fontSize: 13 }}>
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <div key={i} style={{ color: C.faint, fontSize: 11 }}>{d}</div>
            ))}
            {days.map((i) => {
              const day = i + 1;
              if (day > 31) return <div key={i} />;
              const on = day === 6;
              return (
                <div key={i} style={{ display: "grid", placeItems: "center" }}>
                  <div style={{ width: 30, height: 30, borderRadius: 99, display: "grid", placeItems: "center", background: on ? C.gold : "transparent", color: on ? "#111" : C.ivory, fontWeight: on ? 700 : 400, transform: on ? `scale(${1 + 0.15 * Math.sin(p(f, at + 60, at + 75) * Math.PI)})` : undefined }}>{day}</div>
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 14, right: 14, top: 370, borderRadius: 12, background: "rgba(217,187,120,0.14)", borderLeft: `4px solid ${C.gold}`, padding: "10px 12px", ...appear(f, at + 66) }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Nikah · Amal &amp; Hadi</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>Sat 6 Mar · 4:00 PM · Gulmohar Hall</div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const LockScreen: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const k = easeOut(p(f, at, at + 14));
  const n1 = easeOut(p(f, at + 24, at + 38));
  const n2 = easeOut(p(f, at + 60, at + 74));
  const Note: React.FC<{ k: number; app: string; title: string; body: string; top: number }> = ({ k: kk, app, title, body, top }) => (
    <div style={{ position: "absolute", left: 10, right: 10, top, borderRadius: 18, background: "rgba(40,38,46,0.78)", backdropFilter: "blur(10px)", padding: "11px 13px", opacity: kk, transform: `translateY(${(1 - kk) * -30}px) scale(${0.96 + 0.04 * kk})` }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted }}>
        <span style={{ letterSpacing: "0.08em" }}>{app}</span>
        <span>now</span>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{title}</div>
      <div style={{ fontSize: 12.5, color: "rgba(243,236,223,0.8)", marginTop: 2 }}>{body}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "linear-gradient(170deg,#2b2438,#141019 55%,#2a1d14)", opacity: k, zIndex: 20 }}>
      <StatusBar time="" />
      <div style={{ position: "absolute", top: 64, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontSize: 15, color: C.muted }}>Saturday, 6 March</div>
        <div style={{ fontSize: 76, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.05 }}>2:58</div>
      </div>
      <Note k={n1} app="CALENDAR" title="Nikah · Amal & Hadi" body="Today at 4:00 PM · Gulmohar Hall" top={230} />
      <Note k={n2} app="MAPS" title="Leave by 3:40 PM" body="18 min to Gulmohar Hall · traffic is light" top={318} />
    </AbsoluteFill>
  );
};

export const FeaturesFilm: React.FC = () => {
  const f = useCurrentFrame();
  const beats = [
    { kicker: "For every guest · 1", title: <>A countdown on <Em>every phone.</Em></>, line: "Live to the second, in English or Urdu." },
    { kicker: "For every guest · 2", title: <>Directions in <Em>one tap.</Em></>, line: "The venue opens straight in their maps app." },
    { kicker: "For every guest · 3", title: <>Saved to their <Em>calendar.</Em></>, line: "Date, time, venue and an alert, added in one tap." },
    { kicker: "For every guest · 4", title: <>And on the day, <Em>a reminder.</Em></>, line: "Their phone tells them when to leave. Nobody is late." },
  ];
  const i = S.reduce((acc, s, j) => (f >= s ? j : acc), 0);
  const from = S[i];
  const until = i < 3 ? S[i + 1] : END + 20;
  return (
    <Stage>
      <div style={{ position: "absolute", left: 64, top: 150, width: 720 }}>
        <Kicker style={appear(f, from + 2, until)}>{beats[i].kicker}</Kicker>
        <Headline style={{ marginTop: 18, ...appear(f, from + 6, until) }}>{beats[i].title}</Headline>
        <div style={{ marginTop: 26, fontSize: 30, lineHeight: 1.35, color: C.muted, maxWidth: 640, ...appear(f, from + 16, until) }}>{beats[i].line}</div>
      </div>

      <Phone x={PH.x} y={PH.y} w={PH.w}>
        <Countdown />
        <Tap x={SW * 0.18} y={SH - 44} at={S[1] - 6} />
        {f >= S[1] && f < S[2] && <MapScreen at={S[1]} />}
        {f >= S[2] - 6 && f < S[2]}
        <Tap x={SW * 0.5} y={SH - 44} at={S[2] - 6} />
        {f >= S[2] && f < S[3] && <CalendarScreen at={S[2]} />}
        <Tap x={SW * 0.5} y={SH - 46} at={S[2] + 42} />
        {f >= S[3] && <LockScreen at={S[3]} />}
      </Phone>

      <Steps labels={["Countdown", "Maps", "Calendar", "On the day"]} marks={S} />
    </Stage>
  );
};

import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { EndCard, Lockup, Music } from "./parts";
import { C, Film, FloatPhone, Label, Line, Scene, Stage, Tile, easeOut, p, sec, serif } from "./look";
import {
  CollectionScreen,
  EditScreen,
  GuestListScreen,
  LanguageScreen,
  LetterScreen,
  LiveScreen,
  MapScreen,
  OwnVideoScreen,
  PdfChatScreen,
  PhotoStoryScreen,
  RsvpScreen,
  ScratchScreen,
  ShareScreen,
  SongScreen,
  TourScreen,
  VoiceScreen,
} from "./screens";

/**
 * Campaign 1: five reels, 1080×1920 at 30 fps. Each is a list of beats; beats overlap
 * by a few frames so one dissolves into the next. Text stays between y 230 and 1500.
 */

type Beat = [seconds: number, node: React.ReactNode];
const OVERLAP = 8;

function timeline(beats: Beat[]) {
  let at = 0;
  const placed = beats.map(([secs, node]) => {
    const dur = sec(secs);
    const from = at;
    at += dur - OVERLAP;
    return { from, dur, node };
  });
  return { placed, total: at + OVERLAP };
}

const Reel: React.FC<{ beats: Beat[]; music: string }> = ({ beats, music }) => {
  const { placed, total } = timeline(beats);
  return (
    <AbsoluteFill style={{ background: "#050507" }}>
      <Music src={music} total={total} />
      {placed.map((b, i) => (
        <Scene key={i} from={b.from} dur={b.dur}>
          {b.node}
        </Scene>
      ))}
    </AbsoluteFill>
  );
};

/* Phone position used with a line of text above it. */
const PH = { x: 305, y: 560, w: 470 };

const WithPhone: React.FC<{ film?: string; pic?: string; kicker?: string; text: string; children: React.ReactNode; label?: string; size?: number }> = ({ film, pic, kicker, text, children, label, size = 88 }) => (
  <Stage film={film} pic={pic}>
    <Line kicker={kicker} text={text} top={kicker ? 220 : 250} size={size} />
    <FloatPhone {...PH} at={6}>
      {children}
    </FloatPhone>
    {label && <Label top={1560} at={24}>{label}</Label>}
  </Stage>
);

const FullFilm: React.FC<{ film: string; name: string; start?: number }> = ({ film, name, start }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${1.06 + f * 0.0012})` }}>
        <Film src={film} start={start} />
      </div>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,5,7,0.55), rgba(5,5,7,0) 30%, rgba(5,5,7,0) 70%, rgba(5,5,7,0.6))" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1380, textAlign: "center", fontFamily: serif, fontSize: 64, opacity: easeOut(p(f, 6, 20)), textShadow: "0 4px 30px rgba(0,0,0,0.6)" }}>{name}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1468, textAlign: "center", fontSize: 24, letterSpacing: "0.3em", color: C.gold, opacity: easeOut(p(f, 10, 24)) }}>AN IntellAte DESIGN</div>
    </AbsoluteFill>
  );
};

const LogoBeat: React.FC = () => (
  <Stage>
    <div style={{ position: "absolute", top: 820, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <Lockup at={8} scale={1.05} />
    </div>
  </Stage>
);

const End: React.FC<{ line: React.ReactNode }> = ({ line }) => <EndCard at={0} line={line} />;

const Em: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ fontStyle: "italic", color: C.gold }}>{children}</span>;

/** Map, calendar, RSVP and language tiles floating around a phone. */
const FeatureTiles: React.FC<{ at?: number }> = ({ at = 20 }) => (
  <>
    <Tile x={40} y={640} at={at} w={300} drift={0}>
      <div style={{ height: 120, borderRadius: 16, background: "repeating-linear-gradient(32deg,#22302a 0 3px,#16201c 3px 44px)", position: "relative" }}>
        <div style={{ position: "absolute", left: 120, top: 34, width: 40, height: 40, borderRadius: "50% 50% 50% 0", transform: "rotate(-45deg)", background: C.red }} />
      </div>
      <div style={{ fontSize: 28, marginTop: 14 }}>Venue map</div>
    </Tile>
    <Tile x={740} y={760} at={at + 10} w={300} drift={1}>
      <div style={{ fontSize: 22, color: C.red, fontWeight: 600, letterSpacing: "0.1em" }}>MARCH</div>
      <div style={{ fontFamily: serif, fontSize: 96, lineHeight: 1 }}>13</div>
      <div style={{ fontSize: 26, marginTop: 8 }}>Add to calendar</div>
    </Tile>
    <Tile x={60} y={1130} at={at + 20} w={300} drift={2}>
      <div style={{ fontSize: 60, color: C.green, lineHeight: 1 }}>✓</div>
      <div style={{ fontSize: 28, marginTop: 10 }}>128 coming</div>
      <div style={{ fontSize: 22, color: C.muted }}>Live RSVP</div>
    </Tile>
    <Tile x={720} y={1240} at={at + 30} w={320} drift={3}>
      <div style={{ display: "flex", gap: 10 }}>
        <span style={{ padding: "8px 18px", borderRadius: 99, background: C.gold, color: "#1a1408", fontSize: 26, fontWeight: 600 }}>EN</span>
        <span style={{ padding: "8px 18px", borderRadius: 99, border: `1.5px solid ${C.gold}`, fontSize: 28 }}>اردو</span>
      </div>
      <div style={{ fontSize: 26, marginTop: 14 }}>Two languages</div>
    </Tile>
  </>
);

/* ================================================================== 1 · Meet IntellAte */
const R1: Beat[] = [
  [4.4, <LogoBeat />],
  [3.4, <Stage film="sitara-closing"><Line kicker="Intellectual Automations" text="Ideas that *run themselves.*" top={720} /></Stage>],
  [3.4, <Stage film="sitara-opening" dim={0.5}><Line kicker="First up" text="Invitations that open *like a film.*" top={700} /></Stage>],
  [2.4, <FullFilm film="sitara-opening" name="Sitara" />],
  [2.4, <FullFilm film="noor-e-safar-baraat" name="Noor-e-Safar" />],
  [2.4, <FullFilm film="rang-mahal-mehndi" name="Rang Mahal" />],
  [2.4, <FullFilm film="gulnar-opening" name="Gulnar" />],
  [2.4, <FullFilm film="sehra-opening" name="Sehra" start={30} />],
  [5.4, (
    <Stage film="sitara-opening">
      <Line text="Everything, in *one link.*" top={250} size={96} />
      <FloatPhone x={330} y={600} w={420} at={4}><Film src="sitara-opening" /></FloatPhone>
      <FeatureTiles />
    </Stage>
  )],
  [5.6, (
    <Stage film="sitara-mehndi">
      <Line text="Live streams. Voice notes. *Your own videos.*" top={230} size={84} />
      <FloatPhone x={22} y={760} w={320} at={6} tilt={0.6}><LiveScreen /></FloatPhone>
      <FloatPhone x={380} y={660} w={320} at={14} tilt={0.6}><VoiceScreen /></FloatPhone>
      <FloatPhone x={738} y={760} w={320} at={22} tilt={0.6}><OwnVideoScreen /></FloatPhone>
    </Stage>
  )],
  [3.4, <Stage film="noor-e-safar-mehndi"><Line text="If you can imagine it, *we build it.*" top={720} /></Stage>],
  [4.6, <End line={<>Follow the journey.</>} />],
];
export const R1_LEN = timeline(R1).total;
export const MeetIntellAte: React.FC = () => <Reel beats={R1} music="sitara-music.m4a" />;

/* ================================================================== 2 · Not a PDF */
const R2: Beat[] = [
  [2.8, <Stage><Line text="Still sending *a PDF?*" top={760} size={124} /></Stage>],
  [8.4, <WithPhone text="Then the *questions* start." size={84}><PdfChatScreen /></WithPhone>],
  [2.8, <Stage film="sitara-opening"><Line text="Send *one link* instead." top={760} size={120} /></Stage>],
  [6, (
    <Stage film="sitara-opening">
      <Line text="Every answer, *built in.*" top={250} size={92} />
      <FloatPhone x={330} y={600} w={420} at={4}><Film src="sitara-opening" /></FloatPhone>
      <FeatureTiles />
    </Stage>
  )],
  [4.4, <WithPhone pic="sitara-baraat-poster" kicker="Where?" text="Directions in *one tap.*"><MapScreen /></WithPhone>],
  [4, <WithPhone pic="noor-e-safar-opening-poster" kicker="Who's coming?" text="RSVP *inside the card.*"><RsvpScreen /></WithPhone>],
  [4, <WithPhone pic="sehra-opening-poster" kicker="For every elder" text="English or *Urdu.*"><LanguageScreen /></WithPhone>],
  [3.6, <Stage film="rang-mahal-mehndi"><Line text="Plans change? *Same link.*" sub="Update the time or venue. Everyone sees it." top={700} size={104} /></Stage>],
  [4.6, <End line={<>Make your next invite <Em>a link.</Em></>} />],
];
export const R2_LEN = timeline(R2).total;
export const NotAPdf: React.FC = () => <Reel beats={R2} music="gulnar-music.m4a" />;

/* ================================================================== 3 · How to order */
const Steps3: React.FC = () => {
  const items = [
    ["✉", "We confirm by email"],
    ["½", "50% advance to begin"],
    ["◷", "Preview in 24–48 hours"],
    ["✓", "Your private link, ready"],
  ];
  return (
    <>
      {items.map(([icon, t], i) => (
        <Tile key={t} x={150} y={640 + i * 200} at={14 + i * 16} w={780} drift={i}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <div style={{ width: 84, height: 84, borderRadius: 99, background: i === 3 ? C.gold : "rgba(217,187,120,0.16)", color: i === 3 ? "#1a1408" : C.gold, display: "grid", placeItems: "center", fontSize: 40, flex: "none" }}>{icon}</div>
            <div style={{ fontSize: 42 }}>{t}</div>
          </div>
        </Tile>
      ))}
    </>
  );
};

const R3: Beat[] = [
  [3.4, <Stage film="noor-e-safar-opening"><Line kicker="How it works" text="Your invitation in *3 steps.*" top={720} size={116} /></Stage>],
  [7.4, <WithPhone pic="sitara-opening-poster" kicker="Step 1" text="Pick a *design.*" label="Every design is live. Play it."><CollectionScreen /></WithPhone>],
  [7, <WithPhone pic="noor-e-safar-opening-poster" kicker="Step 2" text="Make it *yours.*" label="It changes as you type"><EditScreen /></WithPhone>],
  [5, <WithPhone pic="rang-mahal-opening-poster" kicker="Add anything" text="Photos, videos, *voice notes.*" size={80}><PhotoStoryScreen /></WithPhone>],
  [6, <Stage film="noor-e-safar-mehndi"><Line kicker="Step 3" text="We craft and *send.*" top={230} size={96} /><Steps3 /></Stage>],
  [5, <WithPhone pic="noor-e-safar-opening-poster" kicker="Done" text="Share it *anywhere.*"><ShareScreen /></WithPhone>],
  [4.6, <End line={<>Start with a design <Em>you love.</Em></>} />],
];
export const R3_LEN = timeline(R3).total;
export const HowToOrder: React.FC = () => <Reel beats={R3} music="rang-mahal-music.m4a" />;

/* ================================================================== 4 · What guests see */
const R4: Beat[] = [
  [3.4, <Stage film="noor-e-safar-baraat"><Line text="What guests see when they *tap the link.*" top={680} size={108} /></Stage>],
  [5.4, <WithPhone film="noor-e-safar-baraat" kicker="1" text="A film *opens.*"><Film src="noor-e-safar-baraat" /></WithPhone>],
  [4.4, <WithPhone pic="sitara-opening-poster" kicker="2" text="Scratch to reveal *the date.*" size={84}><ScratchScreen /></WithPhone>],
  [4.6, <WithPhone pic="sitara-baraat-poster" kicker="3" text="Directions and *calendar.*" size={84}><MapScreen /></WithPhone>],
  [4, <WithPhone pic="sehra-opening-poster" kicker="4" text="English or *Urdu.*"><LanguageScreen /></WithPhone>],
  [4, <WithPhone pic="noor-e-safar-opening-poster" kicker="5" text="RSVP *inside the card.*"><RsvpScreen /></WithPhone>],
  [5, <WithPhone film="sitara-waleema" kicker="And for you" text="Every reply, *live.*"><GuestListScreen /></WithPhone>],
  [3.2, <Stage film="sitara-closing"><Line text="One link. *Every answer.*" top={760} size={116} /></Stage>],
  [4.6, <End line={<>Follow for more.</>} />],
];
export const R4_LEN = timeline(R4).total;
export const WhatGuestsSee: React.FC = () => <Reel beats={R4} music="noor-e-safar-music.m4a" />;

/* ================================================================== 5 · Imagine it */
const Prices: React.FC = () => (
  <>
    {[
      ["One event", "PKR 10,000"],
      ["Two events", "PKR 20,000"],
      ["Three events", "PKR 30,000"],
      ["3D, websites, new ideas", "Quoted"],
    ].map(([t, v], i) => (
      <Tile key={t} x={110} y={600 + i * 190} at={14 + i * 12} w={860} drift={i}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 42 }}>{t}</span>
          <span style={{ fontSize: 42, color: C.gold, fontWeight: 500 }}>{v}</span>
        </div>
      </Tile>
    ))}
  </>
);

const R5: Beat[] = [
  [3.8, <Stage film="sitara-closing"><Line text="If you can imagine it, *it can be in your card.*" top={660} size={108} /></Stage>],
  [6.8, <WithPhone film="sitara-mehndi" kicker="For family abroad" text="Stream the *nikah live.*"><LiveScreen /></WithPhone>],
  [8, <WithPhone pic="shaam-opening-poster" kicker="Voices you love" text="A voice note *from Nani.*"><VoiceScreen /></WithPhone>],
  [5.4, <WithPhone film="noor-e-safar-mehndi" kicker="Your footage" text="Your *pre-wedding film.*"><OwnVideoScreen /></WithPhone>],
  [5.8, <WithPhone pic="rang-mahal-opening-poster" kicker="Your photos" text="The story of *how you met.*" size={84}><PhotoStoryScreen /></WithPhone>],
  [5.2, <WithPhone pic="gulnar-opening-poster" kicker="Your music" text="Your song, *as it opens.*"><SongScreen /></WithPhone>],
  [6, <WithPhone pic="sitara-waleema-poster" kicker="Your words" text="A letter *from your parents.*" size={84}><LetterScreen /></WithPhone>],
  [3.2, <Stage film="sitara-closing"><Line text="Or something *no one has made yet.*" top={720} size={104} /></Stage>],
  [6.6, <WithPhone film="lantern-journey" kicker="3D worlds" text="Walk *inside it.*"><TourScreen /></WithPhone>],
  [3.4, <Stage film="lantern-journey"><Line text="A real venue, or a place *that doesn't exist.*" top={700} size={100} /></Stage>],
  [6, <Stage film="noor-e-safar-mehndi"><Line kicker="Simple pricing" text="Priced by *events.*" top={240} size={96} /><Prices /></Stage>],
  [4.8, <End line={<>Tell us the idea. <Em>We'll build it.</Em></>} />],
];
export const R5_LEN = timeline(R5).total;
export const ImagineIt: React.FC = () => <Reel beats={R5} music="shaam-music.m4a" />;

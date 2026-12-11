import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Tap } from "../chapters/kit";
import { Big, BigPhone, Bg, C, Chip, Clip, Em, EndCard, Kick, Lockup, Music, Poster, Say, Video, easeOut, p, s, serif, typed } from "./parts";

/* ------------------------------------------------------------------ 1 */
/** Reel 1 · Meet IntellAte: what the name means, and invitations as the first thing it makes. */
export const R1_LEN = s(24);
export const MeetIntellAte: React.FC = () => {
  const f = useCurrentFrame();
  const lift = easeOut(p(f, s(4), s(4.6)));
  return (
    <Bg>
      <Music src="sitara-music.m4a" total={R1_LEN} />
      {f < s(4.8) && (
        <div style={{ position: "absolute", top: 820 - lift * 60, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: 1 - lift }}>
          <Lockup at={6} scale={1.05} />
        </div>
      )}
      <Say at={s(4.6)} until={s(8.4)} top={640}>
        <Kick>Intellectual Automations</Kick>
        <Big style={{ marginTop: 36 }}>
          We turn ideas into things that <Em>run themselves.</Em>
        </Big>
      </Say>
      <Clip src="sitara-opening.mp4" from={s(8.4)} dur={s(3)} label="Sitara" />
      <Clip src="noor-e-safar-baraat.mp4" from={s(11.3)} dur={s(2.8)} label="Noor-e-Safar" />
      <Clip src="rang-mahal-mehndi.mp4" from={s(14)} dur={s(2.8)} label="Rang Mahal" />
      <Say at={s(8.6)} until={s(16.8)} top={250}>
        <Kick>First up</Kick>
        <Big size={96} style={{ marginTop: 26 }}>
          Invitations that open <Em>like a film.</Em>
        </Big>
      </Say>
      <Say at={s(16.9)} until={s(20.4)} top={420}>
        <Big size={96}>
          Everything guests need, <Em>in one link.</Em>
        </Big>
      </Say>
      <div style={{ position: "absolute", top: 820, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 30, opacity: f < s(20.4) ? 1 : 1 - p(f, s(20.4), s(20.7)) }}>
        {f >= s(16.9) && (
          <>
            <Chip at={s(17.3)}>Film and original music</Chip>
            <Chip at={s(17.7)}>Venue map and calendar</Chip>
            <Chip at={s(18.1)}>Live RSVP</Chip>
            <Chip at={s(18.5)}>English and Urdu</Chip>
          </>
        )}
      </div>
      <EndCard at={s(20.5)} line={<>Follow the journey.</>} />
    </Bg>
  );
};

/* ------------------------------------------------------------------ 2 */
type Msg = { at: number; who?: string; out?: boolean; text?: string; pdf?: boolean };
const Chat: React.FC<{ msgs: Msg[] }> = ({ msgs }) => {
  const f = useCurrentFrame();
  const shown = msgs.filter((m) => f >= m.at);
  return (
    <AbsoluteFill style={{ background: C.chatBg }}>
      <div style={{ position: "absolute", top: 46, left: 0, right: 0, height: 76, display: "flex", alignItems: "center", gap: 14, padding: "0 20px", background: "#141c18" }}>
        <div style={{ width: 46, height: 46, borderRadius: 99, background: "linear-gradient(135deg,#3b6d5a,#22403a)" }} />
        <div>
          <div style={{ fontSize: 21, fontWeight: 600 }}>Family</div>
          <div style={{ fontSize: 15, color: "rgba(233,239,233,0.55)" }}>48 members</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 80, display: "flex", flexDirection: "column", gap: 12, padding: "0 14px" }}>
        {shown.slice(-6).map((m, i) => {
          const k = easeOut(p(f, m.at, m.at + 8));
          const dl = p(f, m.at + 10, m.at + 50);
          return (
            <div key={m.at + "" + i} style={{ display: "flex", justifyContent: m.out ? "flex-end" : "flex-start", opacity: k, transform: `translateY(${(1 - k) * 18}px)` }}>
              <div style={{ maxWidth: "82%", background: m.out ? C.bubbleOut : C.bubbleIn, borderRadius: 18, padding: "11px 16px", fontSize: 21, lineHeight: 1.3, color: "#e9efe9" }}>
                {m.who && <div style={{ fontSize: 16, fontWeight: 600, color: "#7fd6b0", marginBottom: 3 }}>{m.who}</div>}
                {m.pdf ? (
                  <div style={{ display: "flex", gap: 14, alignItems: "center", width: 300 }}>
                    <div style={{ width: 54, height: 66, borderRadius: 8, background: "#c9483c", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 700, color: "#fff" }}>PDF</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 19, fontWeight: 500 }}>invite_final_v3.pdf</div>
                      <div style={{ fontSize: 15, color: "rgba(233,239,233,0.55)" }}>{dl < 1 ? `Downloading… ${Math.round(dl * 100)}%` : "2.4 MB · 1 page"}</div>
                      <div style={{ marginTop: 6, height: 4, borderRadius: 3, background: "rgba(255,255,255,0.12)" }}>
                        <div style={{ width: `${dl * 100}%`, height: "100%", borderRadius: 3, background: "#7fd6b0" }} />
                      </div>
                    </div>
                  </div>
                ) : (
                  m.text
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Reel 2 · Still sending a PDF? The questions a PDF leaves, then one link that answers them. */
export const R2_LEN = s(24);
export const NotAPdf: React.FC = () => {
  const f = useCurrentFrame();
  const swap = s(11);
  const msgs: Msg[] = [
    { at: s(1.6), out: true, pdf: true },
    { at: s(3.4), who: "Khala", text: "Which venue is this? 🤔" },
    { at: s(4.8), who: "Bilal", text: "What time does it start?" },
    { at: s(6.2), who: "Phuppo", text: "Can someone send the location?" },
    { at: s(7.6), out: true, text: "Please tell me who is coming 🙏" },
    { at: s(8.8), who: "Sana", text: "Can't open the file on my phone" },
  ];
  return (
    <Bg>
      <Music src="gulnar-music.m4a" total={R2_LEN} />
      <Say at={4} until={swap} top={250}>
        <Big size={92}>
          Still sending the invitation <Em>as a PDF?</Em>
        </Big>
      </Say>
      {f < swap + 8 && (
        <div style={{ opacity: 1 - p(f, swap - 4, swap + 8) }}>
          <BigPhone at={s(0.6)} y={560} w={500}>
            <Chat msgs={msgs} />
          </BigPhone>
        </div>
      )}
      <Say at={swap + 6} until={s(20.4)} top={250}>
        <Kick>The IntellAte way</Kick>
        <Big size={92} style={{ marginTop: 24 }}>
          Send <Em>one link</Em> instead.
        </Big>
      </Say>
      {f >= swap && f < s(20.6) && (
        <>
          <BigPhone at={swap + 6} x={70} y={600} w={430}>
            <Video src="sitara-opening.mp4" from={swap + 6} />
          </BigPhone>
          <div style={{ position: "absolute", left: 560, top: 640, display: "flex", flexDirection: "column", gap: 28, alignItems: "flex-start" }}>
            <Chip at={swap + s(1.0)} size={34}>Venue map</Chip>
            <Chip at={swap + s(1.6)} size={34}>Date and time</Chip>
            <Chip at={swap + s(2.2)} size={34}>Add to calendar</Chip>
            <Chip at={swap + s(2.8)} size={34}>Live RSVP</Chip>
            <Chip at={swap + s(3.4)} size={34}>Opens on any phone</Chip>
            <Chip at={swap + s(4.0)} size={34}>English · اردو</Chip>
          </div>
          <Say at={swap + s(5.4)} until={s(20.4)} top={1580}>
            <div style={{ fontSize: 40, color: C.muted }}>
              Plans change? <span style={{ color: C.ivory }}>The same link updates.</span>
            </div>
          </Say>
        </>
      )}
      <EndCard at={s(20.5)} line={<>Make your next invite <Em>a link.</Em></>} />
    </Bg>
  );
};

/* ------------------------------------------------------------------ 3 */
const StepTag: React.FC<{ n: number; at: number; until: number; title: string; sub: string }> = ({ n, at, until, title, sub }) => (
  <Say at={at} until={until} top={240}>
    <Kick>Step {n} of 3</Kick>
    <Big size={92} style={{ marginTop: 20 }}>{title}</Big>
    <div style={{ marginTop: 22, fontSize: 36, color: C.muted, lineHeight: 1.35 }}>{sub}</div>
  </Say>
);

const Field: React.FC<{ label: string; value: string; active?: boolean }> = ({ label, value, active }) => (
  <div style={{ marginBottom: 18 }}>
    <div style={{ fontSize: 15, letterSpacing: "0.14em", textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>{label}</div>
    <div style={{ height: 54, borderRadius: 12, background: C.panel2, border: `1.5px solid ${active ? C.gold : C.line}`, display: "flex", alignItems: "center", padding: "0 16px", fontSize: 21 }}>
      {value}
      {active && <span style={{ width: 2, height: 24, background: C.gold, marginLeft: 2 }} />}
    </div>
  </div>
);

/** Reel 3 · How to order in three steps. */
export const R3_LEN = s(27);
export const HowToOrder: React.FC = () => {
  const f = useCurrentFrame();
  const a1 = s(3.2), a2 = s(10), a3 = s(17), end = s(23.4);
  const posters = ["sitara-opening-poster.jpg", "rang-mahal-opening-poster.jpg", "gulnar-opening-poster.jpg", "sehra-opening-poster.jpg", "shaam-opening-poster.jpg", "noor-e-safar-opening-poster.jpg"];
  const scroll = easeOut(p(f, a1 + 20, a1 + s(2.4))) * 260;
  const opened = f >= a1 + s(3.6);
  const n = typed(f, a2 + s(1.2), "Ayesha & Hamza");
  const d = typed(f, a2 + s(2.6), "Saturday, 13 March 2027");
  const v = typed(f, a2 + s(4.2), "Gulmohar Marquee, Lahore");
  return (
    <Bg>
      <Music src="rang-mahal-music.m4a" total={R3_LEN} />
      <Say at={4} until={a1} top={600}>
        <Kick>How it works</Kick>
        <Big style={{ marginTop: 30 }}>
          Your invitation in <Em>3 steps.</Em>
        </Big>
      </Say>

      <StepTag n={1} at={a1} until={a2} title="Pick a design" sub="Every design on the site is live. Open one and play it." />
      {f >= a1 && f < a2 && (
        <BigPhone at={a1} y={700} w={440}>
          {!opened ? (
            <AbsoluteFill style={{ background: C.bg }}>
              <div style={{ position: "absolute", top: 54, left: 18, fontFamily: serif, fontSize: 30 }}>Collection</div>
              <div style={{ position: "absolute", top: 104 - scroll, left: 12, right: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[...posters, ...posters].map((src, i) => (
                  <div key={i} style={{ height: 250, borderRadius: 12, overflow: "hidden", outline: i === 4 && f > a1 + s(3) ? `3px solid ${C.gold}` : undefined }}>
                    <Poster src={src} />
                  </div>
                ))}
              </div>
            </AbsoluteFill>
          ) : (
            <Video src="sehra-opening.mp4" from={a1 + s(3.6)} />
          )}
          <Tap x={110} y={104 - 260 + 2 * 260 + 125} at={a1 + s(3.2)} />
        </BigPhone>
      )}

      <StepTag n={2} at={a2} until={a3} title="Make it yours" sub="Names, dates, venues, your photos. The card changes as you type." />
      {f >= a2 && f < a3 && (
        <BigPhone at={a2} y={760} w={440}>
          <AbsoluteFill style={{ background: C.bg }}>
            <div style={{ height: 300, position: "relative", overflow: "hidden" }}>
              <Poster src="sehra-opening-poster.jpg" />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,0.1),rgba(0,0,0,0.65))" }} />
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, textAlign: "center", fontFamily: serif, fontSize: 38 }}>{n || "Your names"}</div>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 6, textAlign: "center", fontSize: 15, color: C.gold }}>{d}</div>
            </div>
            <div style={{ padding: "22px 18px" }}>
              <Field label="Names" value={n} active={f < a2 + s(2.6)} />
              <Field label="Date" value={d} active={f >= a2 + s(2.6) && f < a2 + s(4.2)} />
              <Field label="Venue" value={v} active={f >= a2 + s(4.2) && f < a2 + s(6)} />
              <div style={{ marginTop: 10, height: 58, borderRadius: 99, background: C.gold, color: "#1a1408", display: "grid", placeItems: "center", fontSize: 21, fontWeight: 600 }}>Send my order</div>
            </div>
          </AbsoluteFill>
          <Tap x={220} y={300 + 22 + 3 * 98 + 10 + 29} at={a2 + s(6.3)} />
        </BigPhone>
      )}

      <StepTag n={3} at={a3} until={end} title="We craft and send" sub="We confirm by email, you pay 50% to start, and your private link arrives ready to share." />
      {f >= a3 && f < end && (
        <div style={{ position: "absolute", top: 820, left: 110, right: 110, display: "flex", flexDirection: "column", gap: 26 }}>
          {[
            ["Order received", "We reply by email to confirm the details"],
            ["50% advance", "Bank transfer, SadaPay or Raast"],
            ["Preview in 24–48 hours", "For designs from the collection"],
            ["Your link is ready", "Share it with everyone, anywhere"],
          ].map(([t, sub], i) => {
            const at = a3 + s(0.8) + i * s(1.1);
            const k = easeOut(p(f, at, at + 12));
            return (
              <div key={t} style={{ display: "flex", gap: 26, alignItems: "center", opacity: k, transform: `translateX(${(1 - k) * 40}px)` }}>
                <div style={{ width: 64, height: 64, borderRadius: 99, background: i === 3 ? C.gold : "rgba(217,187,120,0.15)", color: i === 3 ? "#1a1408" : C.gold, display: "grid", placeItems: "center", fontSize: 30, fontWeight: 600, flex: "none" }}>
                  {i === 3 ? "✓" : i + 1}
                </div>
                <div>
                  <div style={{ fontSize: 40, fontWeight: 500 }}>{t}</div>
                  <div style={{ fontSize: 29, color: C.muted, marginTop: 4 }}>{sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <EndCard at={end} line={<>Start with a design <Em>you love.</Em></>} />
    </Bg>
  );
};

/* ------------------------------------------------------------------ 4 */
/** Reel 4 · What guests see when they tap the link, and what the host sees. */
export const R4_LEN = s(25);
export const WhatGuestsSee: React.FC = () => {
  const f = useCurrentFrame();
  const b = [s(3), s(7.4), s(10.6), s(13.6), s(17.2), s(21.4)];
  const beat = b.reduce((acc, m, i) => (f >= m ? i : acc), -1);
  const lines = ["A film opens", "Scratch to reveal the date", "Map and calendar in one tap", "Guests RSVP inside the card", "You see every reply, live"];
  const scratch = p(f, b[1] + 10, b[1] + s(2.2));
  const coming = Math.round(easeOut(p(f, b[4] + 10, b[4] + s(2.8))) * 128);
  return (
    <Bg>
      <Music src="noor-e-safar-music.m4a" total={R4_LEN} />
      <Say at={4} until={b[0]} top={620}>
        <Big>
          What your guests see when they <Em>tap the link.</Em>
        </Big>
      </Say>
      {beat >= 0 && beat < 5 && (
        <>
          <div style={{ position: "absolute", top: 250, left: 80, right: 80, textAlign: "center" }}>
            {lines.map((l, i) => (
              <div key={l} style={{ position: "absolute", left: 0, right: 0, ...(i === beat ? { opacity: easeOut(p(f, b[i], b[i] + 12)) } : { opacity: 0 }) }}>
                <div style={{ fontSize: 28, letterSpacing: "0.22em", color: C.gold, textTransform: "uppercase" }}>{i + 1} / 5</div>
                <Big size={84} style={{ marginTop: 18 }}>{l}</Big>
              </div>
            ))}
          </div>
          <BigPhone at={b[0]} y={560} w={480}>
            {beat === 0 && <Video src="noor-e-safar-baraat.mp4" from={b[0]} />}
            {beat === 1 && (
              <AbsoluteFill style={{ background: "linear-gradient(170deg,#1f1a14,#0b0a08)", display: "grid", placeItems: "center" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 18, letterSpacing: "0.3em", color: C.gold }}>SAVE THE DATE</div>
                  <div style={{ position: "relative", marginTop: 26, width: 340, height: 150, borderRadius: 18, overflow: "hidden" }}>
                    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: serif, fontSize: 64, background: "#16130e" }}>13 · 03 · 27</div>
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background: "linear-gradient(120deg,#b8954e,#e8d39b,#b8954e)",
                        WebkitMaskImage: `linear-gradient(90deg, transparent ${scratch * 110 - 10}%, black ${scratch * 110 + 6}%)`,
                        maskImage: `linear-gradient(90deg, transparent ${scratch * 110 - 10}%, black ${scratch * 110 + 6}%)`,
                      }}
                    />
                  </div>
                  <div style={{ marginTop: 22, fontSize: 18, color: C.muted }}>Scratch with your finger</div>
                </div>
                <div style={{ position: "absolute", left: 70 + scratch * 300, top: 470 + Math.sin(scratch * 18) * 30, width: 40, height: 40, borderRadius: 99, background: "rgba(255,255,255,0.35)", border: "2px solid #fff", opacity: scratch > 0 && scratch < 1 ? 1 : 0 }} />
              </AbsoluteFill>
            )}
            {beat === 2 && (
              <AbsoluteFill style={{ background: C.bg }}>
                <div style={{ height: 440, position: "relative", background: "repeating-linear-gradient(35deg,#1b2420 0 2px,#141b18 2px 60px), repeating-linear-gradient(-55deg,#1b2420 0 2px,transparent 2px 80px)" }}>
                  <div style={{ position: "absolute", left: 210, top: 160 + (1 - easeOut(p(f, b[2], b[2] + 14))) * -80, width: 46, height: 46, borderRadius: "50% 50% 50% 0", transform: "rotate(-45deg)", background: C.red }} />
                </div>
                <div style={{ padding: 26 }}>
                  <div style={{ fontFamily: serif, fontSize: 36 }}>Baraat</div>
                  <div style={{ fontSize: 19, color: C.muted, marginTop: 6 }}>Saturday 13 March · 7:30 pm</div>
                  <div style={{ fontSize: 19, color: C.muted }}>Gulmohar Marquee, Lahore</div>
                  <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
                    <div style={{ flex: 1, height: 58, borderRadius: 99, background: C.gold, color: "#1a1408", display: "grid", placeItems: "center", fontSize: 19, fontWeight: 600 }}>Directions</div>
                    <div style={{ flex: 1, height: 58, borderRadius: 99, border: `1.5px solid ${C.gold}`, display: "grid", placeItems: "center", fontSize: 19 }}>Add to calendar</div>
                  </div>
                </div>
              </AbsoluteFill>
            )}
            {beat === 3 && (
              <AbsoluteFill style={{ background: C.bg, display: "grid", placeItems: "center" }}>
                {f < b[3] + s(1.8) ? (
                  <div style={{ textAlign: "center", width: 380 }}>
                    <div style={{ fontFamily: serif, fontSize: 40 }}>Will you join us?</div>
                    <div style={{ marginTop: 30, height: 64, borderRadius: 99, background: C.gold, color: "#1a1408", display: "grid", placeItems: "center", fontSize: 22, fontWeight: 600 }}>Joyfully attending</div>
                    <div style={{ marginTop: 14, height: 64, borderRadius: 99, border: `1.5px solid ${C.line}`, display: "grid", placeItems: "center", fontSize: 22, color: C.muted }}>Sadly can't come</div>
                  </div>
                ) : (
                  <div style={{ textAlign: "center", width: 380, opacity: easeOut(p(f, b[3] + s(1.8), b[3] + s(2.2))) }}>
                    <div style={{ fontSize: 60, color: C.gold }}>✓</div>
                    <div style={{ fontFamily: serif, fontSize: 40, marginTop: 10 }}>Thank you, Sara!</div>
                    <div style={{ fontSize: 20, color: C.muted, marginTop: 10 }}>See you on the 13th.</div>
                  </div>
                )}
                <Tap x={232} y={470} at={b[3] + s(1.4)} />
              </AbsoluteFill>
            )}
            {beat === 4 && (
              <AbsoluteFill style={{ background: C.bg, padding: "70px 26px" }}>
                <div style={{ fontFamily: serif, fontSize: 34 }}>Your guest list</div>
                <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
                  {[["Coming", coming, C.green], ["Not coming", Math.round(coming / 9), C.red]].map(([l, n, col]) => (
                    <div key={l as string} style={{ flex: 1, borderRadius: 16, background: C.panel2, padding: 18 }}>
                      <div style={{ fontSize: 48, fontFamily: serif, color: col as string }}>{n as number}</div>
                      <div style={{ fontSize: 16, color: C.muted }}>{l as string}</div>
                    </div>
                  ))}
                </div>
                {["Sara + 1 · coming", "Bilal family (4) · coming", "Khala Rubina · coming", "Hamid · can't come", "Phuppo + 2 · coming"].map((r, i) => (
                  <div key={r} style={{ marginTop: 14, padding: "14px 16px", borderRadius: 12, background: C.panel, fontSize: 18, opacity: easeOut(p(f, b[4] + 14 + i * 9, b[4] + 24 + i * 9)) }}>{r}</div>
                ))}
              </AbsoluteFill>
            )}
          </BigPhone>
        </>
      )}
      <EndCard at={b[5]} line={<>One link. <Em>Every answer.</Em></>} />
    </Bg>
  );
};

/* ------------------------------------------------------------------ 5 */
/** Reel 5 · If you can imagine it, it can be in your card: ideas, 3D tours, prices. */
export const R5_LEN = s(29);
export const ImagineIt: React.FC = () => {
  const f = useCurrentFrame();
  const a = s(3.4), tour = s(13.4), price = s(19.2), end = s(25.4);
  const ideas = [
    "A live stream of the nikah",
    "A voice note from Nani",
    "Your pre-wedding video",
    "A photo story of how you met",
    "GIFs that make the family laugh",
    "A dua from your parents",
    "Your own song, playing as it opens",
    "Anything else you dream up",
  ];
  return (
    <Bg>
      <Music src="shaam-music.m4a" total={R5_LEN} />
      <Say at={4} until={a} top={620}>
        <Big>
          If you can imagine it, <Em>it can be in your card.</Em>
        </Big>
      </Say>
      <Say at={a} until={tour} top={240}>
        <Kick>Bring anything</Kick>
        <Big size={80} style={{ marginTop: 20 }}>Ideas to make it yours</Big>
      </Say>
      {f >= a && f < tour && (
        <div style={{ position: "absolute", top: 560, left: 90, right: 90, display: "flex", flexDirection: "column", gap: 24, opacity: 1 - p(f, tour - 8, tour) }}>
          {ideas.map((t, i) => (
            <Chip key={t} at={a + s(0.5) + i * s(0.95)} size={36} style={i === ideas.length - 1 ? { background: "rgba(217,187,120,0.18)", borderColor: C.gold } : undefined}>
              {t}
            </Chip>
          ))}
        </div>
      )}

      {f >= tour && f < price && (
        <AbsoluteFill style={{ opacity: Math.min(easeOut(p(f, tour, tour + 12)), 1 - p(f, price - 8, price)) }}>
          <div style={{ position: "absolute", inset: 0, transform: `scale(${1 + 0.06 * p(f, tour, price)})` }}>
            <Video src="lantern-journey.mp4" from={tour} />
          </div>
          <AbsoluteFill style={{ background: "linear-gradient(180deg,rgba(5,5,7,0.92) 0%, rgba(5,5,7,0.3) 30%, rgba(5,5,7,0) 50%, rgba(5,5,7,0.85) 82%)" }} />
          <Say at={tour + 6} top={240}>
            <Kick>3D tours</Kick>
            <Big size={84} style={{ marginTop: 20 }}>
              A place that exists, <Em>or one that doesn't yet.</Em>
            </Big>
          </Say>
          <Say at={tour + s(1.8)} top={1340}>
            <div style={{ fontSize: 36, color: C.muted, lineHeight: 1.4 }}>Your venue, your office, a world from a story. Guests walk through it on their phone.</div>
          </Say>
        </AbsoluteFill>
      )}

      <Say at={price} until={end} top={240}>
        <Kick>Simple pricing</Kick>
        <Big size={84} style={{ marginTop: 20 }}>Priced by the number of events</Big>
      </Say>
      {f >= price && f < end && (
        <div style={{ position: "absolute", top: 640, left: 100, right: 100, display: "flex", flexDirection: "column", gap: 22 }}>
          {[
            ["One event", "PKR 10,000"],
            ["Two events", "PKR 20,000"],
            ["Three events", "PKR 30,000"],
            ["3D, websites, custom ideas", "Quoted per project"],
          ].map(([t, v], i) => {
            const at = price + s(0.6) + i * s(0.7);
            const k = easeOut(p(f, at, at + 12));
            return (
              <div key={t} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "30px 36px", borderRadius: 24, background: i === 3 ? "rgba(217,187,120,0.12)" : "rgba(243,236,223,0.05)", border: `1.5px solid ${i === 3 ? C.gold : C.line}`, opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
                <span style={{ fontSize: 38 }}>{t}</span>
                <span style={{ fontSize: 38, color: C.gold, fontWeight: 500 }}>{v}</span>
              </div>
            );
          })}
          <div style={{ marginTop: 18, textAlign: "center", fontSize: 32, color: C.muted, opacity: easeOut(p(f, price + s(3.6), price + s(4))) }}>
            Your photos, videos and voice notes are included.
          </div>
        </div>
      )}
      <EndCard at={end} line={<>Tell us the idea. <Em>We'll build it.</Em></>} />
    </Bg>
  );
};

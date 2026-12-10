/**
 * The fifteen card scores. Each builder returns { song, master } where
 * master holds reverb/tone settings for masterSong().
 *
 * Every arrangement is written so its last bar leads back into its first;
 * note tails that run past the end wrap around to the start of the loop.
 */
import { mtof } from "./core.mjs";
import { Song, Scale, MODES, parseSeq, expectBeats } from "./song.mjs";
import * as I from "./instruments.mjs";

/* ---------------- shared helpers ---------------- */

const hv = (s, v, spread = 0.12) => v * s.rng.range(1 - spread, 1);

function tanpuraDrone(s, midis, { gain = 0.3, send = 0.4, every = 1, sec = 5.5 } = {}) {
  const cache = new Map();
  const get = (m, k) => {
    const key = m + ":" + k;
    if (!cache.has(key)) cache.set(key, I.tanpura(s.rng, mtof(m), sec, 1));
    return cache.get(key);
  };
  const pans = [-0.35, 0.1, 0.3, -0.1];
  for (let b = 0, i = 0; b < s.totalBeats - 1e-9; b += every, i++) {
    const m = midis[i % midis.length];
    s.add(get(m, i % 3), b, { gain: gain * (i % midis.length === 0 ? 1 : 0.82), pan: pans[i % 4], send, jitter: 0.015 });
  }
}

function padAt(s, beat, midis, beats, gain, opts = {}, send = 0.45) {
  const sig = I.pad(s.rng, midis.map(mtof), s.sec(beats), 1, opts);
  s.add(sig, beat, { gain, send, jitter: 0 });
}

/** Render a melody string as one legato reed phrase. */
function reedLineBase(s, beat, str, sc, vel, { pan = 0.08, send = 0.35, kind = "shehnai", gain = 1 } = {}) {
  const seq = parseSeq(str);
  const notes = seq.map((n) => ({
    t: s.sec(n.pos), f: mtof(sc.midi(n.deg, n.oct, n.acc)), dur: s.sec(n.dur) * 0.98,
    v: s.rng.range(0.82, 1), glide: n.glide,
  }));
  s.add(I.reedPhrase(s.rng, notes, vel, kind), beat, { pan, send, gain, jitter: 0 });
  return seq.len;
}

const chord = (sc, deg, oct = 0, n = 3) => Array.from({ length: n }, (_, i) => sc.midi(deg + 2 * i, oct));

/* ======================= 1. Noor e Safar ======================= */
// Yaman-like, santoor + tanpura, 72 bpm
export function noorESafar() {
  const s = new Song({ slug: "noor-e-safar", bpm: 72, meter: 4, bars: 24 });
  const r = s.rng;
  const sc = new Scale(62, MODES.yaman); // Sa = D

  tanpuraDrone(s, [45, 50, 50, 38], { gain: 0.3, send: 0.4 });

  const pads = [
    [50, 57, 62],
    [50, 57, 64], [47, 54, 62], [50, 57, 64], [45, 52, 61],
    [52, 56, 59, 64], [47, 54, 62], [45, 52, 57, 61], [50, 57, 62, 66],
    [50, 57, 64], [47, 54, 62], [50, 57, 62],
  ];
  pads.forEach((p, i) => padAt(s, i * 8, p, 8.6, i >= 5 && i <= 8 ? 0.2 : 0.15, { cut: 1100, atk: 2.2, rel: 2.5, shape: "saw", voices: 3 }));

  const sant = (lvl, pan = -0.12) => (b, m, d) => {
    const v = hv(s, lvl) * (Math.abs(b % 4) < 1e-6 ? 1.06 : 1);
    if (d >= 1.5) {
      for (let x = 0; x < d - 0.3; x += 0.25)
        s.add(I.santoor(r, mtof(m), 0.25, x === 0 ? v : v * (0.4 + 0.08 * Math.sin(x * 5))), b + x, { pan, send: 0.32 });
    } else s.add(I.santoor(r, mtof(m), d, v), b, { pan, send: 0.3 });
  };

  let b = 0;
  // intro: swarmandal-style glide up the raga, then Pa / Sa held in tremolo
  for (let k = 0; k < 14; k++) s.add(I.santoor(r, mtof(sc.midi(k + 1, -1 + (k >= 7 ? 0 : 0))), 0.2, 0.22 + 0.015 * k), b + k * 0.11, { pan: -0.4 + k * 0.06, send: 0.5 });
  b += s.mel(b + 1, "5,:1 1:2 | 5:3", sc, sant(0.5)) + 2;

  const A = [
    "7,:1 2:1 3:1.5 2:0.5 | 3:1 4:1 5:2",
    "4:1 3:1 2:1 3:0.5 2:0.5 | 7,:1 2:1 1:2",
    "3:1 4:1 6:1.5 5:0.5 | 6:1 7:1 8:2",
    "7:1 6:1 5:1 4:0.5 3:0.5 | 2:1 3:0.5 2:0.5 1:2",
  ];
  A.forEach((p, i) => { b += s.mel(b, p, sc, sant(i % 2 ? 0.66 : 0.74, i % 2 ? 0.05 : -0.15)); });

  const B = [
    "5:0.5 6:0.5 7:0.5 8:0.5 9:1 8:1 | 7:0.5 8:0.5 7:0.5 6:0.5 5:2",
    "6:0.5 7:0.5 8:1 10:1.5 9:0.5 | 8:1 7:1 6:2",
    "10:1 9:0.5 8:0.5 7:1 8:1 | 9:1 8:0.5 7:0.5 6:2",
    "5:1 4:0.5 3:0.5 4:1 6:1 | 5:1 3:1 2:2",
  ];
  const bStart = b;
  B.forEach((p, i) => { b += s.mel(b, p, sc, sant(i % 2 ? 0.76 : 0.85, i % 2 ? 0.05 : -0.15)); });
  // jhala: soft low Sa/Pa strikes on the off-beats under B
  for (let x = bStart; x < b; x += 0.5) {
    if (x % 1 === 0) continue;
    s.add(I.santoor(r, mtof(x % 2 < 1 ? 50 : 57), 0.4, hv(s, 0.22)), x, { pan: 0.35, send: 0.3, gain: 0.8 });
  }

  const A2 = [A[0], A[1], "3:1 4:1 5:1 3:1 | 2:1 7,:0.5 2:0.5 1:2"];
  A2.forEach((p, i) => { b += s.mel(b, p, sc, sant(0.64 - i * 0.04, i % 2 ? 0.05 : -0.15)); });
  expectBeats(s, b);
  return { song: s, master: { room: 0.84, damp: 0.45, wet: 1.0, width: 0.95 } };
}

/* ======================= 2. Sehra ======================= */
// Kafi-like, shehnai over a pad, dhol pulse, 84 bpm
export function sehra() {
  const s = new Song({ slug: "sehra", bpm: 84, meter: 4, bars: 28 });
  const r = s.rng;
  const sc = new Scale(60, MODES.kafi); // Sa = C

  const chords = { i: [48, 55, 60, 63], IV: [53, 57, 60, 65], VII: [46, 53, 58, 62], v: [43, 55, 58, 62] };
  const prog = ["i", "i", "i", "IV", "i", "VII", "IV", "VII", "i", "IV", "i", "IV", "VII", "i"];
  prog.forEach((c, i) => padAt(s, i * 8, chords[c], 8.4, i >= 6 && i <= 9 ? 0.24 : 0.19, { cut: 1300, atk: 1.4, rel: 1.8, voices: 3, detune: 9 }));
  // soft reed "sur" drone (Sa) like a shruti box behind the shehnai
  for (let i = 0; i < 7; i++) padAt(s, i * 16, [48, 55], 16.5, 0.1, { cut: 700, atk: 3, rel: 3, voices: 2 }, 0.3);

  // dhol pulse
  for (let bar = 0; bar < 28; bar++) {
    const o = bar * 4;
    const intro = bar < 4;
    const lift = bar >= 12 && bar < 20 ? 1.12 : 1;
    s.add(I.dhol(r, hv(s, 0.9 * lift)), o, { gain: 0.8, send: 0.12 });
    s.add(I.dhol(r, hv(s, 0.7 * lift)), o + 2, { gain: 0.8, send: 0.12 });
    if (!intro) {
      s.add(I.dhol(r, hv(s, 0.45)), o + 1.5, { gain: 0.8, send: 0.12 });
      for (const [p, v] of [[1, 0.35], [2.5, 0.22], [3, 0.38], [3.5, 0.26]]) s.add(I.dhol(r, hv(s, v * lift), "tilli"), o + p, { gain: 0.5, pan: 0.25, send: 0.15 });
      if (lift > 1) s.add(I.dhol(r, hv(s, 0.2), "tilli"), o + 3.75, { gain: 0.5, pan: 0.25, send: 0.15 });
    }
  }

  const ans = (lvl) => (b, m, d) => s.add(I.rabab(r, mtof(m - 12), d * s.spb, hv(s, lvl)), b, { pan: -0.3, send: 0.3, gain: 0.85 });
  const reedLine = (_s, bt, str, sc2, vel) => reedLineBase(s, bt, str, sc2, vel, { gain: 0.42 });
  let b = 16;
  // A
  b += reedLine(s, b, "1:1 2:1 3:1 4:1 | 5:3~ -:1", sc, 0.8);
  b += s.mel(b, "6:0.5 5:0.5 4:0.5 3:0.5 4:1 3:0.5 2:0.5 | 1:3 -:1", sc, ans(0.75));
  b += reedLine(s, b, "5:1 6:1 7:1.5~ 6:0.5 | 5:2 4:1 3:1~", sc, 0.85);
  b += s.mel(b, "4:0.5 3:0.5 2:1 7,:1 1:1 | 1:3 -:1", sc, ans(0.72));
  // B (higher, fuller dhol)
  b += reedLine(s, b, "8:1.5 7:0.5 8:1 9:1 | 10:2~ 9:1 8:1", sc, 0.95);
  b += s.mel(b, "7:0.5 6:0.5 5:1 6:1 7:1 | 8:3 -:1", sc, ans(0.8));
  b += reedLine(s, b, "10:1 11:1~ 10:1 9:1 | 8:1 7:1 6:1 5:1", sc, 0.95);
  const bb = b;
  reedLine(s, bb, "4:1 3:0.5 4:0.5 5:2~ | 4:0.5 3:0.5 2:1 1:2", sc, 0.85);
  b += s.mel(bb, "4:1 3:0.5 4:0.5 5:2 | 4:0.5 3:0.5 2:1 1:2", sc, ans(0.45));
  // A' (sparser)
  b += reedLine(s, b, "1:1 2:1 3:1 4:1 | 5:3~ -:1", sc, 0.72);
  b += s.mel(b, "6:0.5 5:0.5 4:0.5 3:0.5 4:1 3:0.5 2:0.5 | 1:3 -:1", sc, ans(0.66));
  b += s.mel(b, "5:1 6:1 7:1.5 6:0.5 | 5:2 4:1 3:1", sc, ans(0.62));
  b += reedLine(s, b, "4:0.5 3:0.5 2:1 7,:1~ 1:1 | 1:3 -:1", sc, 0.7);
  expectBeats(s, b);
  return { song: s, master: { room: 0.82, damp: 0.5, wet: 0.85, width: 0.9, pre: 0.03 } };
}

/* ======================= 3. Rang Mahal ======================= */
// Bright pentatonic, dholak groove, 96 bpm
export function rangMahal() {
  const s = new Song({ slug: "rang-mahal", bpm: 96, meter: 4, bars: 32 });
  const r = s.rng;
  const sc = new Scale(65, MODES.majpent); // F major pentatonic
  const roots = [41, 38, 46, 48]; // F Dm Bb C
  const pads = [[53, 57, 60, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64]];

  for (let bar = 0; bar < 32; bar++) {
    const o = bar * 4, ci = bar % 4;
    const sec = bar < 4 ? "intro" : bar < 12 ? "A" : bar < 20 ? "B" : bar < 28 ? "A2" : "outro";
    // dholak
    s.add(I.dholakBass(r, hv(s, 0.9), 98), o, { gain: 0.85, send: 0.1 });
    s.add(I.dholakBass(r, hv(s, 0.45), 98), o + 0.75, { gain: 0.85, send: 0.1 });
    s.add(I.dholakBass(r, hv(s, 0.8), 98), o + 2, { gain: 0.85, send: 0.1 });
    s.add(I.dholakBass(r, hv(s, 0.55), 98, 0.22), o + 2.75, { gain: 0.85, send: 0.1 });
    for (const p of [1, 3]) s.add(I.dholakTreble(r, hv(s, 0.75), 430, "na"), o + p, { gain: 0.6, pan: 0.2, send: 0.12 });
    for (const p of [0.5, 1.5, 2.5, 3.5]) s.add(I.dholakTreble(r, hv(s, 0.32), 430, "tit"), o + p, { gain: 0.5, pan: 0.25, send: 0.1 });
    for (const p of [0.25, 1.25, 1.75, 3.25, 3.75]) if (r.chance(0.5)) s.add(I.dholakTreble(r, hv(s, 0.18), 430, "tit"), o + p, { gain: 0.5, pan: 0.25, send: 0.1 });
    // claps in the fuller sections
    if (sec === "A2" || sec === "outro") for (const p of [1, 3]) s.add(I.clap(r, hv(s, 0.5)), o + p, { gain: 0.35, pan: -0.15, send: 0.25 });
    // bass
    if (bar >= 2) {
      const rt = roots[ci];
      for (const [p, d, m] of [[0, 1.2, rt], [1.5, 0.4, rt], [2, 0.9, rt + 7], [3, 0.8, rt + 12]]) s.add(I.upright(r, mtof(m), d * s.spb, hv(s, 0.7)), o + p, { gain: 0.55, send: 0.08 });
    }
    // pad every bar, lighter in intro
    padAt(s, o, pads[ci], 4.2, sec === "intro" ? 0.07 : 0.11, { cut: 1700, atk: 0.3, rel: 0.6, voices: 2 }, 0.35);
  }

  const lead = (lvl) => (b, m, d) => {
    const v = hv(s, lvl);
    if (d >= 1.5) for (let x = 0; x < d - 0.2; x += 0.25) s.add(I.rabab(r, mtof(m), 0.22 * s.spb, x === 0 ? v : v * 0.5), b + x, { pan: -0.12, send: 0.22 });
    else s.add(I.rabab(r, mtof(m), d * s.spb, v), b, { pan: -0.12, send: 0.22 });
  };
  const cel = (lvl, oct = 12) => (b, m, d) => s.add(I.bell(r, mtof(m + oct), d * s.spb, hv(s, lvl), "celesta"), b, { pan: 0.25, send: 0.35 });

  const A = [
    "3:0.5 4:0.5 5:1 4:0.5 3:0.5 2:1 | 3:1.5 1:0.5 2:2",
    "3:0.5 4:0.5 5:1 6:0.5 5:0.5 4:1 | 3:1 2:1 1:2",
    "5:0.5 6:0.5 7:1 6:0.5 5:0.5 4:1 | 5:1.5 3:0.5 4:2",
    "3:0.5 2:0.5 1:1 2:0.5 3:0.5 4:1 | 3:1 2:0.5 1:0.5 1:2",
  ];
  const B = [
    "6:1 7:1 8:1 7:0.5 6:0.5 | 5:2 6:2",
    "8:1 7:1 6:1 5:1 | 4:3 -:1",
    "6:1 5:0.5 6:0.5 7:1 8:1 | 9:2 8:2",
    "7:1 6:1 5:0.5 4:0.5 3:1 | 2:2 1:2",
  ];
  let b = 16;
  A.forEach((p) => { b += s.mel(b, p, sc, lead(0.78)); });
  B.forEach((p, i) => { b += s.mel(b, p, sc, i % 2 ? lead(0.7) : cel(0.62, 0)); });
  A.forEach((p) => { s.mel(b, p, sc, cel(0.28)); b += s.mel(b, p, sc, lead(0.85)); });
  // outro sparkle
  b += s.mel(b, "5:1 6:1 8:2 | -:4 | 8:1 6:1 5:2 | -:4", sc, cel(0.4));
  expectBeats(s, b);
  return { song: s, master: { room: 0.6, damp: 0.5, wet: 0.7, width: 0.9 } };
}

/* ======================= 4. Sitara ======================= */
// Dreamy bells + pad, Bhupali-like, 66 bpm
export function sitara() {
  const s = new Song({ slug: "sitara", bpm: 66, meter: 4, bars: 20 });
  const r = s.rng;
  const sc = new Scale(67, MODES.bhupali); // G
  const pads = [
    [43, 50, 55, 57, 59],
    [43, 50, 55, 57, 59], [40, 47, 55, 59, 62], [45, 52, 57, 59, 62], [38, 45, 50, 52, 59],
    [40, 47, 55, 59, 62], [43, 50, 55, 57, 59], [45, 52, 57, 59, 62], [38, 45, 50, 52, 59],
    [43, 50, 55, 59],
  ];
  pads.forEach((p, i) => padAt(s, i * 8, p, 8.5, i >= 5 && i <= 8 ? 0.26 : 0.21, { cut: 1500, atk: 2.8, rel: 3, voices: 3, detune: 6, shape: "tri", vib: 0.003 }, 0.6));

  const bells = (lvl) => (b, m, d) => s.add(I.bell(r, mtof(m), d * s.spb, hv(s, lvl), "soft"), b, { pan: r.range(-0.25, 0.25), send: 0.55 });
  let b = 8;
  b += s.mel(b, "3:2 2:1 1:1 | 5,:2 1:1 2:1 | 3:3 4:1 | 3:2 2:2", sc, bells(0.7));
  b += s.mel(b, "4:1 5:1 6:2 | 5:1 4:1 3:2 | 5:1 3:1 2:1 1:1 | 1:4", sc, bells(0.66));
  b += s.mel(b, "6:2 7:2 | 8:3 7:1 | 6:2 5:1 4:1 | 5:4", sc, bells(0.8));
  b += s.mel(b, "4:1 5:1 6:1 5:1 | 4:2 3:2 | 2:1 3:1 2:1 1:1 | 5,:2 1:2", sc, bells(0.7));
  b += 8;
  // answering low bell on every phrase start, an octave down
  for (const x of [8, 24, 40, 56]) s.add(I.bell(r, mtof(55), 4 * s.spb, 0.45, "temple"), x, { pan: -0.2, send: 0.6, gain: 0.7 });
  // stars: sparse glockenspiel twinkles across the whole loop
  for (let x = 0; x < s.totalBeats; x += 0.5) {
    if (!r.chance(0.22)) continue;
    const m = sc.midi(r.int(8, 12));
    s.add(I.bell(r, mtof(m), 0.5, r.range(0.12, 0.26), "glock"), x, { pan: r.range(-0.8, 0.8), send: 0.75, gain: 0.55 });
  }
  expectBeats(s, b);
  return { song: s, master: { room: 0.92, damp: 0.4, wet: 1.2, width: 1, pre: 0.04 } };
}

/* ======================= 5. Gulnar ======================= */
// Khamaj-like, plucked strings (sitar + chikari), light tabla, 78 bpm
export function gulnar() {
  const s = new Song({ slug: "gulnar", bpm: 78, meter: 4, bars: 24 });
  const r = s.rng;
  const sc = new Scale(57, MODES.khamaj); // Sa = A
  tanpuraDrone(s, [52, 57, 57, 45], { gain: 0.22, send: 0.35 });

  const sit = (lvl) => (b, m, d, n) => {
    const v = hv(s, lvl);
    if (d >= 1 && r.chance(0.35)) {
      // krintan: quick pull-off from the note above
      const up = sc.midi(n.deg + 1, n.oct);
      s.add(I.sitar(r, mtof(up), 0.08, v * 0.75), b, { pan: 0.1, send: 0.3 });
      s.add(I.sitar(r, mtof(m), d * s.spb, v * 0.85), b + 0.12, { pan: 0.1, send: 0.3 });
    } else s.add(I.sitar(r, mtof(m), d * s.spb, v), b, { pan: 0.1, send: 0.3 });
  };

  // chikari: soft high Sa strums on the off-beats
  for (let x = 0.5; x < s.totalBeats; x += 1) s.add(I.sitar(r, mtof(r.chance(0.7) ? 69 : 76), 0.15, hv(s, 0.18)), x, { pan: -0.3, send: 0.35, gain: 0.55 });

  // tabla theka from bar 3 (keherwa: dha ge na ti na ka dhi na)
  const sa = mtof(57);
  for (let bar = 2; bar < 24; bar++) {
    const o = bar * 4;
    const ff = bar >= 10 && bar < 18 ? 1.1 : 1;
    const hit = (p, dayan, bay, v) => {
      if (dayan) s.add(I.tabla(r, sa, hv(s, v * ff), dayan), o + p, { gain: 0.5, pan: 0.2, send: 0.15 });
      if (bay) s.add(I.bayan(r, hv(s, v * 0.9 * ff), 82, bay), o + p, { gain: 0.6, pan: -0.1, send: 0.12 });
    };
    hit(0, "na", 0.22, 0.8); hit(0.5, null, 0.3, 0.55); hit(1, "na", null, 0.55); hit(1.5, "te", null, 0.4);
    hit(2, "na", null, 0.55); hit(2.5, "te", null, 0.3); hit(3, "tin", 0.25, 0.7); hit(3.5, "na", null, 0.5);
  }

  let b = 0;
  b += s.mel(b, "1:2 5,:2 | 1:3 -:1", sc, sit(0.6));
  b += s.mel(b, "3:1 4:1 5:1 6:1 | 7:1.5 6:0.5 5:2", sc, sit(0.8));
  b += s.mel(b, "4:0.5 3:0.5 4:1 3:1 2:1 | 1:3 -:1", sc, sit(0.72));
  b += s.mel(b, "1:1 3:1 4:1 5:1 | 6:1 #7:1 8:2", sc, sit(0.82));
  b += s.mel(b, "8:0.5 7:0.5 6:1 5:1 4:0.5 3:0.5 | 4:1 3:1 2:1 1:1", sc, sit(0.74));
  // B
  b += s.mel(b, "8:1 9:1 10:2 | 9:0.5 8:0.5 7:1 6:2", sc, sit(0.88));
  b += s.mel(b, "5:1 6:1 7:1 8:1 | 6:3 -:1", sc, sit(0.78));
  b += s.mel(b, "10:1 9:0.5 8:0.5 7:1 6:1 | 5:1 6:0.5 5:0.5 4:2", sc, sit(0.88));
  b += s.mel(b, "3:1 4:0.5 3:0.5 2:1 7,:1 | 1:3 -:1", sc, sit(0.78));
  // A'
  b += s.mel(b, "3:1 4:1 5:1 6:1 | 7:1.5 6:0.5 5:2", sc, sit(0.72));
  b += s.mel(b, "4:0.5 3:0.5 4:1 3:1 2:1 | 1:3 -:1", sc, sit(0.66));
  b += s.mel(b, "1:1 3:1 4:1 5:1 | 4:1 3:1 2:1 1:1", sc, sit(0.64));
  // low pad warmth (very soft)
  for (let i = 0; i < 6; i++) padAt(s, i * 16, [45, 52, 57], 16.5, 0.08, { cut: 800, atk: 3, rel: 3, voices: 2, shape: "tri" }, 0.3);
  expectBeats(s, b);
  return { song: s, master: { room: 0.75, damp: 0.45, wet: 0.85, width: 0.9 } };
}

/* ======================= 6. Shaam ======================= */
// Slow guitar-like fingerpicking + pad, 60 bpm
export function shaam() {
  const s = new Song({ slug: "shaam", bpm: 60, meter: 4, bars: 18 });
  const r = s.rng;
  const sc = new Scale(74, MODES.major); // melody D5 region
  const C = {
    Dmaj7: [38, 57, 61, 66], Bm7: [47, 57, 62, 66], Gmaj7: [43, 54, 59, 62], Asus: [45, 57, 62, 64],
    Fsm7: [42, 57, 61, 64], A7sus: [45, 55, 62, 64], Em7: [40, 55, 59, 62], DF: [42, 57, 62, 66], AC: [37, 57, 61, 64],
  };
  const prog = ["Dmaj7", "Bm7", "Gmaj7", "Asus", "Dmaj7", "Fsm7", "Gmaj7", "A7sus",
    "Em7", "Fsm7", "Gmaj7", "DF", "Em7", "AC", "Bm7", "Gmaj7", "Gmaj7", "Asus"];
  const pat = [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 2], [2.5, 1], [3, 3], [3.5, 2]];
  prog.forEach((name, bar) => {
    const v = C[name], o = bar * 4;
    for (const [p, k] of pat) {
      const d = k === 0 ? 4 : 1.6;
      const lvl = k === 0 ? 0.8 : p % 1 ? 0.42 : 0.52;
      s.add(I.guitar(r, mtof(v[k]), d * s.spb, hv(s, lvl)), o + p, { pan: k === 0 ? -0.1 : -0.25 + 0.15 * k, send: 0.3, jitter: 0.012 });
    }
    padAt(s, o, v.slice(1).map((m) => m + 12), 4.2, bar >= 8 && bar < 16 ? 0.16 : 0.12, { cut: 900, atk: 1.5, rel: 2, voices: 3, detune: 8 }, 0.5);
  });

  const mel = (lvl) => (b, m, d) => s.add(I.guitar(r, mtof(m), Math.min(d, 3) * s.spb, hv(s, lvl), true), b, { pan: 0.2, send: 0.4, gain: 0.95 });
  let b = 0;
  b += s.mel(b, "3:2 2:1 1:1 | 2:3 -:1 | 3:1 5:1 7:1.5 6:0.5 | 5:4 | 3:2 2:1 1:1 | 7,:3 -:1 | 1:1 2:1 3:1 5:1 | 4:2 5:2", sc, mel(0.62));
  b += s.mel(b, "5:1.5 6:0.5 5:1 3:1 | 2:4 | 3:1.5 4:0.5 5:1 6:1 | 5:2 3:2 | 2:1.5 3:0.5 2:1 1:1 | 7,:2 5,:2 | 6,:1 7,:1 1:1 2:1 | 3:2 2:2", sc, mel(0.7));
  b += 8;
  expectBeats(s, b);
  return { song: s, master: { room: 0.8, damp: 0.55, wet: 0.9, width: 0.9 } };
}

/* ======================= 7. Mehr ======================= */
// Bhairavi-like drone + soft bells, 56 bpm
export function mehr() {
  const s = new Song({ slug: "mehr", bpm: 56, meter: 4, bars: 16 });
  const r = s.rng;
  const sc = new Scale(64, MODES.bhairavi); // Sa = E
  tanpuraDrone(s, [47, 52, 52, 40], { gain: 0.36, send: 0.45, sec: 6.5 });
  for (let i = 0; i < 4; i++) padAt(s, i * 16, [40, 47, 52], 16.6, 0.14, { cut: 600, atk: 4, rel: 4, voices: 2, shape: "sine" }, 0.4);

  const bells = (lvl) => (b, m, d) => s.add(I.bell(r, mtof(m), d * s.spb, hv(s, lvl, 0.18), "soft", { tauScale: 1.3 }), b, { pan: r.range(-0.2, 0.2), send: 0.55 });
  let b = 0;
  b += s.mel(b, "1:2 2:1 3:1 | 4:3 3:1 | 2:2 1:2 | 6,:2 7,:1 1:1", sc, bells(0.6));
  b += s.mel(b, "4:2 5:1 6:1 | 5:3 4:1 | 3:1 2:1 3:1 2:1 | 1:4", sc, bells(0.56));
  b += s.mel(b, "5:2 6:1 7:1 | 8:4 | 9:1 8:1 7:1 6:1 | 5:2 4:2 | 3:1 4:1 3:1 2:1 | 1:4", sc, bells(0.68));
  b += 8;
  for (const x of [0, 32, 56]) s.add(I.bell(r, mtof(52), 6 * s.spb, 0.5, "temple"), x, { pan: 0.15, send: 0.6, gain: 0.75 });
  expectBeats(s, b);
  return { song: s, master: { room: 0.93, damp: 0.5, wet: 1.2, width: 1, pre: 0.05 } };
}

/* ======================= 8. Dholak Raat ======================= */
// Dholak groove + claps, harmonium hook, 110 bpm
export function dholakRaat() {
  const s = new Song({ slug: "dholak-raat", bpm: 110, meter: 4, bars: 36 });
  const r = s.rng;
  const sc = new Scale(57, MODES.aeolian); // A minor (Asavari-like)
  const rootsA = ["A", "A", "G", "A", "F", "G", "A", "A"];
  const rootsB = ["F", "G", "A", "A", "F", "G", "E", "A"];
  const roots = [...["A", "A", "G", "A"], ...rootsA, ...rootsB, ...["A", "A", "G", "A"], ...rootsA, ...["A", "G", "F", "E"]];
  const R = { A: 45, G: 43, F: 41, E: 40 };
  const T = { A: [57, 60, 64], G: [55, 59, 62], F: [53, 57, 60], E: [52, 56, 59] };

  roots.forEach((c, bar) => {
    const o = bar * 4;
    const sec = bar < 4 ? "intro" : bar < 12 ? "A" : bar < 20 ? "B" : bar < 24 ? "break" : bar < 32 ? "A2" : "outro";
    // dholak (chalti)
    const bassHits = sec === "break" ? [[0, 0.9], [2, 0.7]] : [[0, 0.95], [0.75, 0.45], [1.5, 0.6], [2, 0.85], [3.5, 0.6]];
    for (const [p, v] of bassHits) s.add(I.dholakBass(r, hv(s, v), 96, p === 3.5 ? 0.25 : 0), o + p, { gain: 0.9, send: 0.1 });
    for (const p of [0.5, 1, 2.5, 3]) s.add(I.dholakTreble(r, hv(s, p % 1 ? 0.55 : 0.8), 440, "na"), o + p, { gain: 0.65, pan: 0.2, send: 0.12 });
    for (const p of [0.25, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75]) if (r.chance(sec === "break" ? 0.8 : 0.45)) s.add(I.dholakTreble(r, hv(s, 0.25), 440, "tit"), o + p, { gain: 0.55, pan: 0.25, send: 0.1 });
    // claps / snaps
    if (sec === "A") for (const p of [1, 3]) s.add(I.snap(r, hv(s, 0.5)), o + p, { gain: 0.35, pan: -0.25, send: 0.2 });
    if (sec === "B" || sec === "A2" || sec === "outro" || sec === "intro") for (const p of [1, 3]) s.add(I.clap(r, hv(s, 0.6)), o + p, { gain: 0.42, pan: -0.15, send: 0.22 });
    if (sec === "break") for (const p of [0, 1, 2, 3]) s.add(I.clap(r, hv(s, 0.5)), o + p, { gain: 0.38, pan: -0.15, send: 0.25 });
    // bass
    if (sec !== "break" && sec !== "intro") {
      const rt = R[c];
      for (const [p, d, m] of [[0, 1, rt], [1.5, 0.5, rt], [2, 1, rt + 7], [3.5, 0.5, rt + 12]]) s.add(I.upright(r, mtof(m), d * s.spb, hv(s, 0.7)), o + p, { gain: 0.6, send: 0.06 });
    }
    // harmonium chord stabs on the and-of-2 and 4 (soft)
    if (sec !== "intro") for (const p of [1.5, 3.5]) s.add(I.harmonium(r, T[c].map(mtof), 0.45 * s.spb, hv(s, 0.5)), o + p, { gain: 0.16, pan: 0.3, send: 0.2 });
    if (sec === "break") s.add(I.harmonium(r, T[c].map(mtof), 3.8 * s.spb, 0.6), o, { gain: 0.2, pan: 0.2, send: 0.3 });
  });

  const hm = (lvl) => (b, m, d) => s.add(I.harmonium(r, [mtof(m)], d * s.spb * 0.9, hv(s, lvl)), b, { pan: -0.08, send: 0.22, gain: 0.85 });
  const A = [
    "8:0.5 8:0.5 9:0.5 10:0.5 9:1 8:1 | 7:0.5 8:0.5 9:1 5:2",
    "6:0.5 6:0.5 7:0.5 8:0.5 7:1 6:1 | 5:0.5 6:0.5 5:0.5 4:0.5 5:2",
    "10:0.5 10:0.5 11:0.5 12:0.5 11:1 10:1 | 9:0.5 10:0.5 9:0.5 8:0.5 7:2",
    "6:0.5 7:0.5 8:1 7:0.5 6:0.5 5:1 | 4:0.5 3:0.5 4:0.5 5:0.5 8:2",
  ];
  const B = [
    "12:1 11:0.5 10:0.5 11:1 12:1 | 13:2 12:2",
    "11:0.5 10:0.5 9:1 10:1 8:1 | 9:3 -:1",
    "12:1 11:0.5 10:0.5 9:1 10:1 | 8:1 7:1 6:1 5:1",
    "6:0.5 7:0.5 8:1 7:1 5:1 | 8:3 -:1",
  ];
  let b = 16;
  A.forEach((p) => { b += s.mel(b, p, sc, hm(0.75)); });
  B.forEach((p) => { b += s.mel(b, p, sc, hm(0.85)); });
  b += 16; // break: dholak + claps + sustained harmonium
  A.forEach((p) => { b += s.mel(b, p, sc, hm(0.8)); });
  b += 16;
  expectBeats(s, b - 16 + 16);
  if (b !== s.totalBeats) throw new Error("dholak-raat length");
  return { song: s, master: { room: 0.55, damp: 0.5, wet: 0.6, width: 0.85 } };
}

/* ======================= 9. Kangan ======================= */
// Music-box bells, 3/4 time, 88 bpm
export function kangan() {
  const s = new Song({ slug: "kangan", bpm: 88, meter: 3, bars: 32 });
  const r = s.rng;
  const sc = new Scale(69, MODES.major); // A major
  const A1 = [1, 6, 4, 5, 1, 3, 4, 5];
  const A2 = [1, 6, 4, 5, 1, 3, [4, 5], 1];
  const B = [4, 5, 3, 6, 2, 5, 1, 1];
  const prog = [...A1, ...A2, ...B, ...A1];
  prog.forEach((c, bar) => {
    const o = bar * 3;
    const [c1, c2] = Array.isArray(c) ? c : [c, c];
    s.add(I.bell(r, mtof(sc.midi(c1, -2)), 1, hv(s, 0.55), "musicbox"), o, { pan: -0.2, send: 0.35 });
    const t2 = chord(sc, c2, -1);
    for (const p of [1, 2]) s.add(I.bell(r, mtof(t2[1]), 0.5, hv(s, 0.3), "musicbox"), o + p, { pan: -0.1, send: 0.35 });
    for (const p of [1, 2]) s.add(I.bell(r, mtof(t2[2]), 0.5, hv(s, 0.26), "musicbox"), o + p + 0.01, { pan: 0.05, send: 0.35 });
    padAt(s, o, chord(sc, c1, -1).map((m) => m - 12), 3.2, 0.06, { cut: 900, atk: 0.8, rel: 1.2, voices: 2, shape: "sine" }, 0.4);
  });
  const mb = (lvl, oct = 0) => (b, m, d) => s.add(I.bell(r, mtof(m + oct), d * s.spb, hv(s, lvl), "musicbox"), b, { pan: 0.15, send: 0.4 });
  const melA1 = "5:1 3:1 5:1 | 6:2 5:1 | 4:1 3:1 2:1 | 2:3 | 5:1 3:1 5:1 | 7:2 5:1 | 6:1 5:1 4:1 | 5:3";
  let b = 0;
  b += s.mel(b, melA1, sc, mb(0.8));
  b += s.mel(b, "5:1 3:1 5:1 | 6:2 8:1 | 8:1 6:1 4:1 | 2:3 | 3:1 2:1 3:1 | 5:2 3:1 | 2:1 7,:1 2:1 | 1:3", sc, mb(0.8));
  b += s.mel(b, "6:1 8:1 6:1 | 5:2 7:1 | 7:1 5:1 3:1 | 3:2 1:1 | 2:1 4:1 6:1 | 7:2 5:1 | 5:1 3:1 1:1 | 3:3", sc, mb(0.85));
  b += s.mel(b, melA1, sc, mb(0.6, 12));
  expectBeats(s, b);
  return { song: s, master: { room: 0.78, damp: 0.4, wet: 0.95, width: 0.95 } };
}

/* ======================= 10. Pehli Kiran ======================= */
// Lullaby glockenspiel over rocking triplets, 64 bpm
export function pehliKiran() {
  const s = new Song({ slug: "pehli-kiran", bpm: 64, meter: 4, bars: 18 });
  const r = s.rng;
  const sc = new Scale(67, MODES.major); // G
  const prog = [1, 4, 1, 5, 1, 4, 5, 1, 6, 4, 1, 5, 6, 4, 5, 1, 4, 5];
  const arp = [0, 1, 2, 3, 2, 1];
  prog.forEach((c, bar) => {
    const o = bar * 4;
    const t = chord(sc, c, -1);
    const tones = [t[0], t[1], t[2], t[0] + 12];
    for (let k = 0; k < 12; k++) s.add(I.bell(r, mtof(tones[arp[k % 6]]), 0.4, hv(s, k % 3 ? 0.22 : 0.3), "celesta"), o + k / 3, { pan: -0.25 + 0.1 * (k % 6), send: 0.45, gain: 0.7 });
    for (const p of [0, 2]) s.add(I.subBass(r, mtof(sc.midi(c, -2)), 1.8 * s.spb, hv(s, 0.6)), o + p, { gain: 0.5, send: 0.05 });
    padAt(s, o, t.map((m) => m), 4.3, 0.1, { cut: 800, atk: 1.2, rel: 1.6, voices: 2, shape: "sine" }, 0.5);
  });
  const glk = (lvl) => (b, m, d) => s.add(I.bell(r, mtof(m + 12), d * s.spb, hv(s, lvl), "glock"), b, { pan: 0.12, send: 0.5 });
  let b = 0;
  b += s.mel(b, "3:1.5 2:0.5 1:2 | 4:1.5 3:0.5 2:2 | 3:1 5:1 8:1.5 7:0.5 | 5:3 -:1", sc, glk(0.75));
  b += s.mel(b, "3:1.5 2:0.5 1:2 | 6:1.5 5:0.5 4:2 | 2:1 5:1 4:1 2:1 | 1:4", sc, glk(0.7));
  b += s.mel(b, "3:2 1:2 | 4:1 6:1 8:2 | 5:1.5 4:0.5 3:2 | 2:4 | 3:1 5:1 6:2 | 8:1.5 7:0.5 6:2 | 5:1 4:1 2:2 | 1:4", sc, glk(0.68));
  b += s.mel(b, "6:2 8:2 | 7:2 5:2", sc, glk(0.5));
  expectBeats(s, b);
  return { song: s, master: { room: 0.82, damp: 0.5, wet: 1.0, width: 0.95 } };
}

/* ======================= 11. Jashn ======================= */
// Upbeat synth pluck + kick, 118 bpm
export function jashn() {
  const s = new Song({ slug: "jashn", bpm: 118, meter: 4, bars: 40 });
  const r = s.rng;
  const sc = new Scale(65, MODES.aeolian); // F minor
  const degs = [1, 6, 3, 7];
  const arpPat = [0, 1, 2, 3, 2, 1, 2, 3];
  for (let bar = 0; bar < 40; bar++) {
    const o = bar * 4, d = degs[bar % 4];
    const sec = bar < 4 ? "intro" : bar < 12 ? "A" : bar < 20 ? "B" : bar < 24 ? "break" : bar < 32 ? "drop" : "outro";
    const t = chord(sc, d, 0);
    const tones = [t[0], t[1], t[2], t[0] + 12];
    const prog = sec === "intro" ? (bar % 4) / 4 : 0;
    const cut = { intro: 0.35 + 0.4 * prog, A: 0.8, B: 0.9, break: 0.5, drop: 1, outro: 0.6 }[sec];
    for (let k = 0; k < 8; k++) s.add(I.synthPluck(r, mtof(tones[arpPat[k]]), 0.45 * s.spb, hv(s, k % 2 ? 0.45 : 0.6), { cut, decay: 0.25 }), o + k / 2, { pan: k % 2 ? 0.3 : -0.3, send: 0.3, gain: 0.55 });
    padAt(s, o, chord(sc, d, -1, 4), 4.1, sec === "break" ? 0.22 : 0.15, { cut: 1500, atk: 0.4, rel: 0.6, voices: 3, detune: 10 }, 0.4);
    const four = sec === "A" || sec === "B" || sec === "drop";
    if (four) for (let p = 0; p < 4; p++) s.add(I.kick(r, hv(s, 0.95, 0.05)), o + p, { gain: 0.85, send: 0.02, jitter: 0 });
    if (sec === "outro") for (const p of [0, 2]) s.add(I.kick(r, 0.8), o + p, { gain: 0.7, send: 0.02, jitter: 0 });
    if (four || sec === "outro") for (const p of [0.5, 1.5, 2.5, 3.5]) s.add(I.subBass(r, mtof(sc.midi(d, -2)), 0.42 * s.spb, hv(s, 0.8)), o + p, { gain: 0.55, send: 0, jitter: 0 });
    if (sec === "B" || sec === "drop") {
      for (const p of [1, 3]) s.add(I.clap(r, hv(s, 0.6)), o + p, { gain: 0.42, send: 0.25, jitter: 0.002 });
      for (const p of [0.5, 1.5, 2.5, 3.5]) s.add(I.hat(r, hv(s, 0.4)), o + p, { gain: 0.12, pan: 0.35, send: 0.05, jitter: 0.002 });
    }
  }
  const lead = (lvl) => (b, m, d) => s.add(I.synthPluck(r, mtof(m + 12), d * s.spb * 0.9, hv(s, lvl), { cut: 1.1, decay: 0.55 }), b, { pan: 0.05, send: 0.35, gain: 0.8 });
  const L1 = "5:0.5 5:0.5 6:0.5 5:0.5 3:1 1:1 | 1:0.5 3:0.5 6:1 5:0.5 3:0.5 1:1 | 3:0.5 5:0.5 7:1 5:0.5 7:0.5 8:1 | 7:1 5:0.5 4:0.5 2:2";
  const L2 = "8:0.5 8:0.5 7:0.5 8:0.5 10:1 8:1 | 6:1 8:1 10:1 8:1 | 7:0.5 8:0.5 7:0.5 5:0.5 3:2 | 4:1 5:1 7:2";
  let b = 48;
  b += s.mel(b, L1, sc, lead(0.7));
  b += s.mel(b, L2, sc, lead(0.75));
  b = 96;
  b += s.mel(b, L1, sc, lead(0.8));
  b += s.mel(b, L2, sc, lead(0.85));
  expectBeats(s, b + 32);
  return { song: s, master: { room: 0.65, damp: 0.45, wet: 0.6, width: 0.9 } };
}

/* ======================= 12. Chandi Saal ======================= */
// Waltz: piano-like melody and oom-pah-pah, strings pad, 84 bpm
export function chandiSaal() {
  const s = new Song({ slug: "chandi-saal", bpm: 84, meter: 3, bars: 36 });
  const r = s.rng;
  const sc = new Scale(63, MODES.major); // E♭
  const intro = [1, 4, 1, 5];
  const A = [1, 3, 4, 5, 6, 2, 5, 1];
  const B = [4, 1, 6, 5, 2, 5, 1, 5];
  const prog = [...intro, ...A, ...A, ...B, ...A];
  prog.forEach((c, bar) => {
    const o = bar * 3;
    const t = chord(sc, c, -1, c === 5 && bar === 31 ? 4 : 3);
    s.add(I.piano(r, mtof(sc.midi(c, -2)), 1.6 * s.spb, hv(s, 0.62)), o, { pan: -0.15, send: 0.3 });
    for (const p of [1, 2]) for (const m of t.slice(1)) s.add(I.piano(r, mtof(m), 0.7 * s.spb, hv(s, 0.34)), o + p, { pan: -0.05, send: 0.3, gain: 0.6 });
    if (bar >= 4) padAt(s, o, chord(sc, c, -1, 3), 3.15, bar >= 20 && bar < 28 ? 0.2 : 0.15, { cut: 1700, atk: 0.6, rel: 1.2, voices: 4, detune: 9, vib: 0.003 }, 0.5);
  });
  const pn = (lvl) => (b, m, d) => s.add(I.piano(r, mtof(m), d * s.spb, hv(s, lvl)), b, { pan: 0.12, send: 0.32 });
  const str = (lvl) => (b, m, d) => padAt(s, b, [m], d, lvl, { cut: 2200, atk: 0.25, rel: 0.5, voices: 4, detune: 7, vib: 0.004 }, 0.5);
  const mA = "5:2 3:1 | 5:1.5 7:0.5 5:1 | 6:2 4:1 | 5:3 | 6:2 8:1 | 9:1.5 8:0.5 6:1 | 7:1 5:1 2:1 | 3:3";
  const mA2 = "5:2 3:1 | 5:1.5 7:0.5 9:1 | 8:2 6:1 | 5:3 | 6:1 8:1 10:1 | 9:2 6:1 | 5:1 4:1 2:1 | 1:3";
  const mB = "8:2 6:1 | 5:2 3:1 | 3:1 6:1 8:1 | 7:3 | 6:1.5 4:0.5 2:1 | 2:1 5:1 7:1 | 8:2 5:1 | 4:1 5:1 7:1";
  let b = 12;
  b += s.mel(b, mA, sc, pn(0.72));
  s.mel(b, mA2, sc, str(0.12));
  b += s.mel(b, mA2, sc, pn(0.66));
  b += s.mel(b, mB, sc, pn(0.78));
  b += s.mel(b, mA, sc, pn(0.68));
  expectBeats(s, b);
  return { song: s, master: { room: 0.82, damp: 0.45, wet: 0.95, width: 0.95 } };
}

/* ======================= 13. Northbeam Opening ======================= */
// Minimal modern pulse, 100 bpm
export function northbeamOpening() {
  const s = new Song({ slug: "northbeam-opening", bpm: 100, meter: 4, bars: 32 });
  const r = s.rng;
  const sc = new Scale(70, MODES.major); // B♭
  const blocks = [
    { pad: [46, 57, 60, 62, 65], bass: 34, pulse: 70, arp: [58, 62, 65, 69] },
    { pad: [43, 53, 57, 58, 62], bass: 31, pulse: 70, arp: [55, 58, 62, 65] },
    { pad: [39, 55, 58, 62, 69], bass: 27, pulse: 70, arp: [51, 55, 58, 62] },
    { pad: [41, 58, 60, 62, 65], bass: 29, pulse: 72, arp: [53, 58, 60, 65] },
  ];
  const motif = ["5:1.5 3:1.5 2:1 | -:4", "6:1.5 5:1.5 3:1 | -:4", "7:1.5 5:1.5 3:1 | -:4", "8:1.5 6:1.5 5:1 | 4:4"];
  const cel = (lvl) => (b, m, d) => s.add(I.bell(r, mtof(m), d * s.spb, hv(s, lvl), "celesta"), b, { pan: 0.2, send: 0.45 });
  for (let blk = 0; blk < 16; blk++) {
    const o = blk * 8, B = blocks[blk % 4];
    const sec = blk < 4 ? "intro" : blk < 8 ? "A" : blk < 12 ? "B" : "C";
    padAt(s, o, B.pad, 8.3, sec === "B" ? 0.2 : 0.16, { cut: 1100, atk: 1.5, rel: 1.8, voices: 3, detune: 6 }, 0.45);
    for (let k = 0; k < 16; k++) {
      const acc = [0, 3, 6].includes(k % 8);
      const m = sec === "B" ? B.arp[[0, 1, 2, 3, 2, 1, 3, 2][k % 8]] + 12 : B.pulse;
      s.add(I.bell(r, mtof(m), 0.4 * s.spb, hv(s, acc ? 0.55 : 0.36, 0.05), "marimba"), o + k / 2, { pan: -0.2, send: 0.2, gain: 0.7, jitter: 0.002 });
    }
    const full = sec === "A" || sec === "B" || (sec === "C" && blk < 14);
    if (full) {
      for (let p = 0; p < 8; p += 2) s.add(I.kick(r, 0.8, 1.05), o + p, { gain: 0.6, send: 0.02, jitter: 0 });
      for (const p of [0, 2.5, 4, 6.5]) s.add(I.subBass(r, mtof(B.bass + 12), (p % 4 === 0 ? 2.2 : 1.2) * s.spb, hv(s, 0.8, 0.05)), o + p, { gain: 0.5, send: 0, jitter: 0 });
      for (let p = 0.5; p < 8; p += 1) s.add(I.shaker(r, hv(s, 0.4)), o + p, { gain: 0.1, pan: 0.4, send: 0.1, jitter: 0.002 });
      for (const p of [2, 6]) s.add(I.snap(r, hv(s, 0.45)), o + p, { gain: 0.22, pan: -0.3, send: 0.3, jitter: 0.002 });
    }
    if (sec !== "intro" && !(sec === "C" && blk >= 14)) s.mel(o, motif[blk % 4], sc, cel(sec === "B" ? 0.65 : 0.55));
    if (sec === "intro" && blk >= 2) s.mel(o, motif[blk % 4], sc, cel(0.32));
  }
  return { song: s, master: { room: 0.72, damp: 0.4, wet: 0.7, width: 0.95 } };
}

/* ======================= 14. Northbeam Handover ======================= */
// Warm acoustic strums, upright bass, shaker, 92 bpm
export function northbeamHandover() {
  const s = new Song({ slug: "northbeam-handover", bpm: 92, meter: 4, bars: 30 });
  const r = s.rng;
  const sc = new Scale(67, MODES.major); // G
  const V = {
    G: [43, 47, 50, 55, 59, 67], D: [42, 50, 57, 62, 66], Em: [40, 47, 52, 55, 59, 64], C: [48, 52, 55, 60, 64],
    Am: [45, 52, 57, 60, 64], Dn: [50, 57, 62, 66], Ds: [50, 57, 62, 67],
  };
  const bassRoot = { G: 43, D: 38, Em: 40, C: 36, Am: 45, Dn: 38, Ds: 38 };
  const prog = ["G", "G", "G", "D", "Em", "C", "G", "D", "Em", "C", "C", "Dn", "G", "Em", "Am", "C", "Dn", "Ds",
    "G", "D", "Em", "C", "G", "D", "Em", "C", "C", "Dn", "G", "G"];
  const strum = [[0, "d", 0.8], [1, "d", 0.55], [1.5, "u", 0.4], [2.5, "u", 0.45], [3, "d", 0.6], [3.5, "u", 0.38]];
  prog.forEach((c, bar) => {
    const o = bar * 4, v = V[c];
    const sec = bar < 2 ? "intro" : bar < 10 ? "A" : bar < 18 ? "B" : bar < 26 ? "A2" : "outro";
    for (const [p, dir, lvl] of strum) {
      const strings = dir === "d" ? v : v.slice(-3).reverse();
      strings.forEach((m, j) => s.add(I.guitar(r, mtof(m), 1.4 * s.spb, hv(s, lvl * (dir === "d" && j === 0 ? 1 : 0.85)), true), o + p + j * 0.022, { pan: -0.35 + 0.12 * j, send: 0.22, gain: 0.55, jitter: 0.003 }));
    }
    if (sec !== "intro") {
      const br = bassRoot[c];
      for (const [p, m, d] of [[0, br, 1.4], [2, br + 7, 0.9], [3.5, br + (bar % 2 ? 12 : 7), 0.4]]) s.add(I.upright(r, mtof(m), d * s.spb, hv(s, 0.75)), o + p, { gain: 0.65, send: 0.06 });
      for (let p = 0; p < 4; p += 0.5) s.add(I.shaker(r, hv(s, p % 1 ? 0.55 : 0.3)), o + p, { gain: 0.14, pan: 0.35, send: 0.08, jitter: 0.003 });
    }
    if (sec === "B" || sec === "A2") {
      for (const p of [0, 2]) s.add(I.kick(r, 0.7, 0.9), o + p, { gain: 0.5, send: 0.03, jitter: 0 });
      for (const p of [1, 3]) s.add(I.snap(r, hv(s, 0.5)), o + p, { gain: 0.25, pan: -0.2, send: 0.25 });
    }
  });
  const lead = (lvl) => (b, m, d) => s.add(I.guitar(r, mtof(m), Math.min(d, 2.5) * s.spb, hv(s, lvl), true), b, { pan: 0.25, send: 0.32, gain: 0.85 });
  let b = 40;
  b += s.mel(b, "3:2 5:2 | 6:1 5:1 2:2 | 3:1 2:1 1:2 | 7,:2 5,:2 | 6,:1 1:1 3:2 | 5:1 3:1 1:2 | 2:2 7,:2 | 2:3 -:1", sc, lead(0.72));
  b += s.mel(b, "3:1 5:1 5:1.5 6:0.5 | 5:2 2:2 | 3:1 2:1 1:1 3:1 | 1:4 | 3:1 5:1 8:1.5 7:0.5 | 7:1 6:1 5:2 | 5:1 6:1 5:1 3:1 | 2:4", sc, lead(0.78));
  expectBeats(s, b + 16);
  return { song: s, master: { room: 0.6, damp: 0.5, wet: 0.65, width: 0.9 } };
}

/* ======================= 15. Northbeam Gala ======================= */
// Deco swing: brushed snare, walking bass, piano comping, vibes, 104 bpm
export function northbeamGala() {
  const s = new Song({ slug: "northbeam-gala", bpm: 104, meter: 4, bars: 32, swing: 0.64 });
  const r = s.rng;
  const sc = new Scale(65, MODES.major); // F
  const Q = {
    F6: [5, [0, 4, 7, 9]], D7: [2, [0, 4, 7, 10]], Gm7: [7, [0, 3, 7, 10]], C7: [0, [0, 4, 7, 10]],
    Am7: [9, [0, 3, 7, 10]], Bbmaj7: [10, [0, 4, 7, 11]], Bbm6: [10, [0, 3, 7, 9]],
  };
  const A = [["F6"], ["D7"], ["Gm7"], ["C7"], ["Am7", "D7"], ["Gm7", "C7"], ["F6"], ["Gm7", "C7"]];
  const Br = [["Bbmaj7"], ["Bbm6"], ["Am7"], ["D7"], ["Gm7"], ["C7"], ["F6"], ["Gm7", "C7"]];
  const form = [...A, ...A, ...Br, ...A];
  // flatten into half-bar chord slots
  const slots = [];
  form.forEach((bar, i) => {
    if (bar.length === 1) slots.push({ beat: i * 4, len: 4, ch: bar[0] });
    else { slots.push({ beat: i * 4, len: 2, ch: bar[0] }); slots.push({ beat: i * 4 + 2, len: 2, ch: bar[1] }); }
  });
  const bassPitch = (pc) => 36 + ((pc - 0 + 12) % 12) - (pc > 7 ? 12 : 0); // keep within ~E1..G2
  slots.forEach((sl, i) => {
    const [pc, ints] = Q[sl.ch];
    const next = slots[(i + 1) % slots.length];
    const nRoot = bassPitch(Q[next.ch][0]);
    const root = bassPitch(pc);
    // walking bass
    const walk = sl.len === 4 ? [root, root + ints[1], root + ints[2], nRoot + (r.chance(0.5) ? 1 : -1)] : [root, nRoot + (r.chance(0.5) ? 1 : -1)];
    walk.forEach((m, k) => s.add(I.upright(r, mtof(m), 0.9 * s.spb, hv(s, k === 0 ? 0.85 : 0.7)), sl.beat + k, { gain: 0.75, send: 0.08 }));
    // piano shell voicing in 53..67
    const voic = [ints[1], ints[3], ints[2] === 7 ? 14 : ints[2]].map((x) => { let m = 48 + ((pc + x) % 12); while (m < 53) m += 12; return m; });
    const hits = sl.len === 4 ? [[0, 0.9, 0.5], [1.5, 0.4, 0.38]] : [[0, 0.9, 0.45]];
    for (const [p, d, v] of hits) voic.forEach((m) => s.add(I.piano(r, mtof(m), d * s.spb, hv(s, v)), sl.beat + p, { pan: -0.2, send: 0.25, gain: 0.45 }));
  });
  // brushes + feathered kick
  for (let bar = 0; bar < 32; bar++) {
    const o = bar * 4;
    for (let p = 0; p < 4; p++) {
      s.add(I.brush(r, hv(s, 0.4), "swish"), o + p, { gain: 0.22, pan: 0.25, send: 0.12, jitter: 0.003 });
      s.add(I.kick(r, 0.5, 0.95), o + p, { gain: 0.16, send: 0, jitter: 0.002 });
    }
    for (const p of [1, 3]) s.add(I.brush(r, hv(s, 0.7), "tap"), o + p, { gain: 0.4, pan: 0.2, send: 0.18 });
    for (const p of [1.5, 3.5]) if (r.chance(0.7)) s.add(I.brush(r, hv(s, 0.3), "tap"), o + p, { gain: 0.25, pan: 0.2, send: 0.15 });
  }
  const vib = (lvl) => (b, m, d) => s.add(I.bell(r, mtof(m), d * s.spb, hv(s, lvl), "vibes", { damp: true, tauScale: 1.2 }), b, { pan: 0.2, send: 0.35 });
  const mA1 = "3:1 5:1.5 3:0.5 2:1 | #1:1.5 6,:0.5 -:2 | 4:0.5 5:0.5 6:1 5:0.5 4:0.5 3:1 | 2:3 -:1 | 3:0.5 4:0.5 5:1 7:1 5:1 | 6:1.5 5:0.5 4:2 | 3:1 1:1 6,:1 1:1 | 2:2 7,:1 -:1";
  const mA2 = mA1.replace(/\| 2:2 7,:1 -:1$/, "| 2:1 3:1 1:2");
  const mB = "4:1 6:1 8:1 7:1 | b6:2 4:1 -:1 | 3:1 5:1 7:1 6:1 | 5:1.5 #4:0.5 3:2 | 2:1 4:1 6:1 5:1 | 4:1.5 3:0.5 2:2 | 3:1 1:1 6,:2 | 2:1 7,:1 5,:2";
  let b = 0;
  b += s.mel(b, mA1, sc, vib(0.7));
  b += s.mel(b, mA2, sc, vib(0.72));
  b += s.mel(b, mB, sc, vib(0.78));
  b += s.mel(b, mA1, sc, vib(0.68));
  expectBeats(s, b);
  return { song: s, master: { room: 0.7, damp: 0.5, wet: 0.65, width: 0.9 } };
}

export const TRACKS = {
  "noor-e-safar": noorESafar,
  sehra,
  "rang-mahal": rangMahal,
  sitara,
  gulnar,
  shaam,
  mehr,
  "dholak-raat": dholakRaat,
  kangan,
  "pehli-kiran": pehliKiran,
  jashn,
  "chandi-saal": chandiSaal,
  "northbeam-opening": northbeamOpening,
  "northbeam-handover": northbeamHandover,
  "northbeam-gala": northbeamGala,
};

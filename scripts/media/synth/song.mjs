/**
 * Song timeline, scales and a tiny melody notation.
 *
 * Notation: space-separated tokens  [#|b]<degree|->[' or ,]*[:beats][~]
 *   degree 1..n is a scale degree (wraps into higher octaves past n),
 *   ' raises an octave, , lowers one, # / b are chromatic alterations,
 *   - is a rest, ~ marks a glide (meend) into the note, | is ignored.
 *   The duration carries over from the previous token.
 */
import { SR, Rng, hashStr, nsamp } from "./core.mjs";

export const MODES = {
  yaman: [0, 2, 4, 6, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  bilawal: [0, 2, 4, 5, 7, 9, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  kafi: [0, 2, 3, 5, 7, 9, 10],
  khamaj: [0, 2, 4, 5, 7, 9, 10],
  bhairavi: [0, 1, 3, 5, 7, 8, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  bhupali: [0, 2, 4, 7, 9],
  majpent: [0, 2, 4, 7, 9],
};

export class Scale {
  constructor(root, iv) {
    this.root = root;
    this.iv = iv;
  }
  midi(deg, oct = 0, acc = 0) {
    const n = this.iv.length;
    const d = deg - 1;
    const o = Math.floor(d / n);
    const i = ((d % n) + n) % n;
    return this.root + 12 * (o + oct) + this.iv[i] + acc;
  }
}

export function parseSeq(str) {
  const out = [];
  let pos = 0, last = 1;
  for (const tok of str.trim().split(/\s+/)) {
    if (!tok || tok === "|") continue;
    const m = tok.match(/^([#b]?)(-|\d+)([',]*)(?::([\d.]+))?(~?)$/);
    if (!m) throw new Error("bad melody token: " + tok);
    const dur = m[4] ? parseFloat(m[4]) : last;
    last = dur;
    if (m[2] === "-") { pos += dur; continue; }
    let oct = 0;
    for (const ch of m[3]) oct += ch === "'" ? 1 : -1;
    out.push({ pos, dur, deg: parseInt(m[2], 10), oct, acc: m[1] === "#" ? 1 : m[1] === "b" ? -1 : 0, glide: m[5] === "~" });
    pos += dur;
  }
  out.len = pos;
  return out;
}

export class Song {
  constructor({ slug, bpm, meter = 4, bars, swing = 0 }) {
    this.slug = slug;
    this.bpm = bpm;
    this.meter = meter;
    this.bars = bars;
    this.swing = swing;
    this.spb = 60 / bpm;
    this.totalBeats = bars * meter;
    this.dur = this.totalBeats * this.spb;
    this.N = Math.round(this.dur * SR);
    this.dry = [new Float32Array(this.N), new Float32Array(this.N)];
    this.wet = [new Float32Array(this.N), new Float32Array(this.N)];
    this.rng = new Rng(hashStr(slug));
  }
  /** beat → seconds (with optional swing of off-beat 8ths; swing = on-beat share, e.g. 0.64). */
  t(beat) {
    if (!this.swing) return beat * this.spb;
    const b = Math.floor(beat), p = beat - b;
    const q = p < 0.5 ? p * (this.swing / 0.5) : this.swing + (p - 0.5) * ((1 - this.swing) / 0.5);
    return (b + q) * this.spb;
  }
  /** Mix a mono Float32Array or [L, R] into the loop at `beat` (wrapping around the end). */
  add(sig, beat, { gain = 1, pan = 0, send = 0.2, jitter = 0.004 } = {}) {
    const ts = this.t(beat) + (jitter ? this.rng.bi() * jitter : 0);
    const start = Math.round(ts * SR);
    const p = (Math.max(-1, Math.min(1, pan)) + 1) / 2;
    const gl = Math.cos((p * Math.PI) / 2) * Math.SQRT2 * gain;
    const gr = Math.sin((p * Math.PI) / 2) * Math.SQRT2 * gain;
    const stereo = Array.isArray(sig);
    const sL = stereo ? sig[0] : sig, sR = stereo ? sig[1] : sig;
    const N = this.N;
    const [dL, dR] = this.dry, [wL, wR] = this.wet;
    let idx = ((start % N) + N) % N;
    for (let i = 0; i < sL.length; i++) {
      const l = sL[i] * gl, r = sR[i] * gr;
      dL[idx] += l; dR[idx] += r;
      if (send) { wL[idx] += l * send; wR[idx] += r * send; }
      if (++idx >= N) idx = 0;
    }
  }
  /** Play a melody string from `beat`; play(beat, midi, durBeats, note) per note. Returns its length in beats. */
  mel(beat, str, scale, play) {
    const seq = parseSeq(str);
    for (const n of seq) play(beat + n.pos, scale.midi(n.deg, n.oct, n.acc), n.dur, n);
    return seq.len;
  }
  sec(beats) {
    return beats * this.spb;
  }
}

/** Assert helper: sections must add up to the loop length. */
export function expectBeats(song, got, label = "") {
  if (Math.abs(got - song.totalBeats) > 1e-6) throw new Error(`${song.slug}: arrangement covers ${got} beats, loop is ${song.totalBeats} ${label}`);
}

export { nsamp };

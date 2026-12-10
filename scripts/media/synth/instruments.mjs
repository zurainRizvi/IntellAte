/**
 * Instrument toolkit. Every function renders ONE note (or one hit) into a
 * fresh mono Float32Array (pads return [L, R]) normalised to peak = vel.
 */
import {
  SR, TAU, clamp, cents, nsamp, bq, filt, svfLP, noise, addPartial,
  tableFromAmps, sawTable, osc, normalize, fadeEdges, release, mixInto, removeDC,
} from "./core.mjs";

/* =================== Karplus–Strong core =================== */

/**
 * Extended Karplus–Strong string. Tuned with a first-order Thiran allpass.
 * t60: decay (s) at the fundamental; bright: excitation brightness 0..1;
 * damp: loop lowpass weight 0.05 (bright sustain) .. 0.5 (dark);
 * pick: pick position (comb on the excitation); muteAt: seconds after which
 * the string is damped to muteT60.
 */
export function ksString(rng, f, n, o = {}) {
  const { t60 = 3, bright = 0.5, damp = 0.5, pick = 0.15, muteAt = Infinity, muteT60 = 0.15, excScale = 1 } = o;
  const out = new Float32Array(n);
  const P = SR / f;
  const S = clamp(damp, 0.02, 0.5);
  const eLen = Math.max(2, Math.round(P * excScale));
  const e = new Float32Array(eLen);
  let lp = 0;
  const a = 0.08 + 0.88 * bright;
  for (let i = 0; i < eLen; i++) {
    lp += a * (rng.bi() - lp);
    e[i] = lp;
  }
  const pd = Math.max(1, Math.round(pick * P));
  for (let i = eLen - 1; i >= pd; i--) e[i] -= 0.9 * e[i - pd];
  removeDC(e);
  let L = P - S;
  let Ni = Math.floor(L);
  let fr = L - Ni;
  if (fr < 0.5) { Ni -= 1; fr += 1; }
  const C = (1 - fr) / (1 + fr);
  const dl = new Float32Array(Ni);
  let idx = 0, xprev = 0, apx = 0, apy = 0;
  const rho = Math.pow(10, -3 / (f * t60));
  const rhoM = Math.pow(10, -3 / (f * muteT60));
  const muteN = muteAt === Infinity ? Infinity : Math.round(muteAt * SR);
  for (let i = 0; i < n; i++) {
    const x = dl[idx];
    const r = i < muteN ? rho : rhoM;
    const lf = r * ((1 - S) * x + S * xprev);
    xprev = x;
    const ap = C * lf + apx - C * apy;
    apx = lf;
    apy = ap;
    dl[idx] = ap + (i < eLen ? e[i] : 0);
    out[i] = x;
    if (++idx >= Ni) idx = 0;
  }
  return out;
}

/** Hammered dulcimer: two detuned strings per course + sympathetic octave shimmer. */
export function santoor(rng, f, dur, vel = 1) {
  const t60 = clamp(5.2 - 1.1 * Math.log2(f / 220), 1.8, 6);
  const n = nsamp(Math.min(6.5, t60 + 0.6));
  const out = new Float32Array(n);
  for (const c of [-2.4, 2.1]) {
    const s = ksString(rng, f * cents(c), n, { t60, bright: 0.5 + 0.3 * vel, pick: 0.11, damp: 0.3, excScale: 0.45 });
    mixInto(out, normalize(s), 0.5);
  }
  const sym = normalize(ksString(rng, f * 2 * cents(1.5), n, { t60: t60 * 1.2, bright: 0.25, damp: 0.45 }));
  mixInto(out, sym, 0.09, Math.round(0.03 * SR));
  filt(out, bq("lp", 6200, 0.6));
  filt(out, bq("hs", 4000, 0.7, -3));
  return normalize(fadeEdges(out), vel);
}

/** Sitar-like: bright string with a jawari buzz band and soft sympathetic ring. */
export function sitar(rng, f, dur, vel = 1) {
  const t60 = clamp(3.8 - 0.8 * Math.log2(f / 220), 1.4, 4.5);
  const n = nsamp(dur + 2.2);
  const s = normalize(ksString(rng, f, n, { t60, bright: 0.62, pick: 0.07, damp: 0.22, muteAt: dur + 0.7, muteT60: 0.5 }));
  const z = new Float32Array(n);
  for (let i = 0; i < n; i++) z[i] = s[i] * Math.abs(s[i]);
  filt(z, bq("bp", 2100, 0.8));
  filt(z, bq("lp", 5500, 0.7));
  normalize(z, 1);
  const out = new Float32Array(n);
  let env = 1;
  const k = Math.exp(-1 / (0.9 * SR));
  for (let i = 0; i < n; i++) {
    out[i] = s[i] + 0.32 * z[i] * env;
    env *= k;
  }
  const sym = normalize(ksString(rng, f * 2 * cents(-2), n, { t60: 4.5, bright: 0.2, damp: 0.5 }));
  mixInto(out, sym, 0.06, Math.round(0.05 * SR));
  filt(out, bq("peak", 900, 1.2, 2));
  filt(out, bq("lp", 6500, 0.6));
  return normalize(fadeEdges(out), vel);
}

/** Guitar-like pluck. steel=false: nylon (dark, short); steel=true: bright, long. */
export function guitar(rng, f, dur, vel = 1, steel = false) {
  const t60 = steel ? clamp(5 - Math.log2(f / 110), 2, 6) : clamp(3.8 - 0.7 * Math.log2(f / 110), 1.5, 4.5);
  const n = nsamp(dur + 0.6);
  const s = ksString(rng, f, n, {
    t60, bright: (steel ? 0.55 : 0.3) + 0.25 * vel, pick: steel ? 0.12 : 0.2, damp: steel ? 0.33 : 0.5,
    muteAt: dur, muteT60: 0.2,
  });
  filt(s, bq("peak", 115, 1.0, 3));
  filt(s, bq("peak", 240, 1.2, 2));
  if (steel) filt(s, bq("peak", 2800, 1, 1.5));
  filt(s, bq("lp", steel ? 6500 : 4500, 0.7));
  return normalize(fadeEdges(s), vel);
}

/** Rabab/mandolin-ish short bright pluck with a woody body. */
export function rabab(rng, f, dur, vel = 1) {
  const n = nsamp(dur + 0.5);
  const out = new Float32Array(n);
  for (const c of [-3, 3]) {
    const s = ksString(rng, f * cents(c), n, { t60: 1.4, bright: 0.65, pick: 0.1, damp: 0.38, muteAt: dur, muteT60: 0.12 });
    mixInto(out, normalize(s), 0.5);
  }
  filt(out, bq("peak", 750, 1.4, 4));
  filt(out, bq("lp", 5500, 0.7));
  return normalize(fadeEdges(out), vel);
}

/** Upright-bass-like pluck: dark KS + sine reinforcement. */
export function upright(rng, f, dur, vel = 1) {
  const n = nsamp(dur + 0.4);
  const s = normalize(ksString(rng, f, n, { t60: 2.4, bright: 0.25, pick: 0.22, damp: 0.5, muteAt: dur, muteT60: 0.1 }));
  const sub = new Float32Array(n);
  addPartial(sub, f, 0.7, 0.5, 0, 0.006);
  release(sub, dur, 0.04);
  mixInto(s, sub, 1);
  filt(s, bq("lp", 1600, 0.7));
  return normalize(fadeEdges(s), vel);
}

/** Clean sine-ish sub bass for modern tracks. */
export function subBass(rng, f, dur, vel = 1) {
  const n = nsamp(dur + 0.2);
  const out = new Float32Array(n);
  addPartial(out, f, 1, 1.4, 0, 0.008);
  addPartial(out, f * 2, 0.18, 0.5, 0, 0.008);
  addPartial(out, f * 3, 0.05, 0.25, 0, 0.008);
  release(out, dur, 0.05);
  return normalize(fadeEdges(out), vel);
}

/* =================== Drones & pads =================== */

/**
 * Tanpura string: additive with a sweeping "jawari" formant that travels
 * down the harmonic series over the life of the pluck.
 */
export function tanpura(rng, f, sec = 5.5, vel = 1) {
  const n = nsamp(sec);
  const out = new Float32Array(n);
  const K = clamp(Math.floor(6500 / f), 8, 64);
  const B = 64;
  const sweep0 = K * 0.75, sweepTau = rng.range(0.9, 1.4);
  for (let k = 1; k <= K; k++) {
    const fk = f * k * (1 + rng.bi() * 0.00015);
    const base = 1 / Math.pow(k, 0.85);
    const w = (TAU * fk) / SR;
    const cr = Math.cos(w), ci = Math.sin(w);
    let re = Math.cos(rng.r() * TAU), im = Math.sin(rng.r() * TAU);
    for (let b0 = 0; b0 < n; b0 += B) {
      const t = b0 / SR;
      const c = 2 + sweep0 * Math.exp(-t / sweepTau);
      const jaw = 0.25 + Math.exp(-((k - c) * (k - c)) / (2 * 9));
      const env = Math.min(1, t / 0.01) * Math.exp(-t / (sec * 0.42));
      const a = base * jaw * env;
      const e = Math.min(n, b0 + B);
      for (let i = b0; i < e; i++) {
        out[i] += a * im;
        const nr = re * cr - im * ci;
        im = re * ci + im * cr;
        re = nr;
      }
    }
  }
  filt(out, bq("lp", 5000, 0.6));
  return normalize(fadeEdges(out, 0.4), vel);
}

/**
 * Warm pad: detuned band-limited saws (or soft sines) through a lowpass, stereo.
 * freqs: array of Hz. Returns [L, R].
 */
export function pad(rng, freqs, dur, vel = 1, o = {}) {
  const { cut = 1400, voices = 3, detune = 7, atk = 1.2, rel = 1.8, shape = "saw", vib = 0.002, q = 0.6 } = o;
  const n = nsamp(dur + rel);
  const L = new Float32Array(n), R = new Float32Array(n);
  freqs.forEach((f, fi) => {
    for (let v = 0; v < voices; v++) {
      const det = voices === 1 ? 0 : -detune + (2 * detune * v) / (voices - 1);
      const fv = f * cents(det + rng.bi() * 1.5);
      const table = shape === "saw" ? sawTable(fv, Math.min(cut * 4, 8000))
        : shape === "tri" ? tableFromAmps([1, 0, 0.11, 0, 0.04, 0, 0.02], "tri")
        : tableFromAmps([1, 0.25, 0.08, 0.03], "sine");
      const fr = new Float32Array(n);
      const vr = rng.range(0.15, 0.35), vp = rng.r() * TAU;
      for (let i = 0; i < n; i++) fr[i] = fv * (1 + vib * Math.sin((TAU * vr * i) / SR + vp));
      const sig = osc(table, fr, n, rng.r());
      const side = (fi + v) % 2 === 0 ? 1 : -1;
      const pan = 0.5 + side * 0.35 * (voices === 1 ? 0.5 : 1);
      const gl = Math.cos((pan * Math.PI) / 2), gr = Math.sin((pan * Math.PI) / 2);
      for (let i = 0; i < n; i++) { L[i] += sig[i] * gl; R[i] += sig[i] * gr; }
    }
  });
  for (const ch of [L, R]) {
    filt(ch, bq("lp", cut, q));
    filt(ch, bq("lp", cut * 1.6, 0.6));
    filt(ch, bq("hp", 60, 0.7));
    const an = Math.round(atk * SR), dn = Math.round(dur * SR);
    for (let i = 0; i < n; i++) {
      let g = 1;
      if (i < an) g = Math.sin(((i / an) * Math.PI) / 2) ** 2;
      if (i >= dn) g *= Math.cos((Math.min(1, (i - dn) / (rel * SR)) * Math.PI) / 2) ** 2;
      ch[i] *= g;
    }
  }
  let m = 0;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i]));
  const g = vel / (m || 1);
  for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; }
  return [L, R];
}

/* =================== Reeds =================== */

/**
 * Legato reed phrase (shehnai-like, kept soft). notes: [{t, f, dur, v, glide}]
 * with t relative seconds. Continuous oscillator with portamento (meend),
 * delayed vibrato, formant-shaped spectrum and a breath layer.
 */
export function reedPhrase(rng, notes, vel = 1, kind = "shehnai") {
  const last = notes[notes.length - 1];
  const n = nsamp(last.t + last.dur + 0.6);
  const freq = new Float32Array(n), target = new Float32Array(n);
  let fPrev = notes[0].f;
  for (let j = 0; j < notes.length; j++) {
    const nt = notes[j];
    const a = Math.round(nt.t * SR), b = Math.min(n, Math.round((nt.t + nt.dur) * SR));
    const nextStart = j + 1 < notes.length ? Math.round(notes[j + 1].t * SR) : n;
    const legato = j > 0 && nt.t - (notes[j - 1].t + notes[j - 1].dur) < 0.03;
    const gl = legato ? (nt.glide ? 0.22 : 0.045) : 0;
    const vph = rng.r() * TAU;
    for (let i = a; i < nextStart && i < n; i++) {
      const tt = (i - a) / SR;
      let fc = nt.f;
      if (gl > 0 && tt < gl) {
        const x = tt / gl;
        const s = x * x * (3 - 2 * x);
        fc = fPrev * Math.pow(nt.f / fPrev, s);
      }
      const depth = 0.011 * clamp((tt - 0.28) / 0.45, 0, 1);
      freq[i] = fc * (1 + depth * Math.sin(TAU * 5.1 * tt + vph));
      if (i < b) target[i] = nt.v ?? 1;
    }
    fPrev = nt.f;
  }
  for (let i = 0; i < Math.round(notes[0].t * SR); i++) freq[i] = notes[0].f;
  // amplitude smoothing (attack ~45ms, release ~110ms)
  const amp = new Float32Array(n);
  let y = 0;
  const ka = 1 - Math.exp(-1 / (0.045 * SR)), kr = 1 - Math.exp(-1 / (0.11 * SR));
  for (let i = 0; i < n; i++) {
    const tg = target[i];
    y += (tg > y ? ka : kr) * (tg - y);
    amp[i] = y;
  }
  const fs = notes.map((x) => x.f).sort((p, q) => p - q);
  const fmed = fs[Math.floor(fs.length / 2)];
  const amps = [];
  const F1 = kind === "shehnai" ? 1150 : 800, F2 = kind === "shehnai" ? 2500 : 1900;
  for (let k = 1; k * fmed < 5000; k++) {
    const fk = k * fmed;
    amps.push((1 / Math.pow(k, 0.75)) * (0.35 + 1.6 * Math.exp(-(((fk - F1) / 450) ** 2)) + 0.7 * Math.exp(-(((fk - F2) / 650) ** 2))));
  }
  const table = tableFromAmps(amps);
  const out = osc(table, freq, n, rng.r());
  const br = noise(rng, n);
  filt(br, bq("bp", 1600, 0.9));
  for (let i = 0; i < n; i++) out[i] = (out[i] + br[i] * 0.05) * amp[i];
  filt(out, bq("lp", 4200, 0.7));
  filt(out, bq("lp", 5500, 0.6));
  filt(out, bq("hp", 120, 0.7));
  return normalize(fadeEdges(out, 0.05), vel);
}

/** Harmonium: paired beating reeds, chord or single note. */
export function harmonium(rng, freqs, dur, vel = 1) {
  const n = nsamp(dur + 0.25);
  const out = new Float32Array(n);
  for (const f of freqs) {
    const amps = [];
    for (let k = 1; k * f < 5000; k++) amps.push((1 / Math.pow(k, 0.6)) * (k % 2 ? 1.25 : 0.8) * (0.5 + Math.exp(-(((k * f - 850) / 500) ** 2))));
    const table = tableFromAmps(amps);
    osc(table, f * cents(-3.5), n, rng.r(), out, 0.5);
    osc(table, f * cents(3.5), n, rng.r(), out, 0.5);
  }
  const an = Math.round(0.035 * SR), dn = Math.round(dur * SR);
  const kr = Math.exp(-1 / (0.07 * SR));
  let g = 1;
  for (let i = 0; i < n; i++) {
    let e = i < an ? i / an : 1;
    if (i >= dn) { g *= kr; e *= g; }
    out[i] *= e;
  }
  filt(out, bq("lp", 3800, 0.7));
  filt(out, bq("hp", 110, 0.7));
  return normalize(fadeEdges(out), vel);
}

/* =================== Mallets, bells, keys =================== */

const BELLS = {
  glock: { p: [[1, 1, 1], [2.76, 0.22, 0.32], [5.4, 0.05, 0.12]], tau: 0.7, atk: 0.0015, mallet: 0.03 },
  soft: { p: [[1, 1, 1], [2.0, 0.3, 0.55], [3.0, 0.14, 0.33], [4.17, 0.07, 0.2], [5.43, 0.035, 0.12]], tau: 1.7, atk: 0.006 },
  temple: { p: [[0.5, 0.25, 1.3], [1, 1, 1], [1.5, 0.12, 0.7], [2.0, 0.35, 0.5], [2.74, 0.12, 0.3], [3.76, 0.05, 0.18]], tau: 2.2, atk: 0.008 },
  musicbox: { p: [[1, 1, 1], [2.0, 0.07, 0.3], [3.0, 0.1, 0.22], [5.93, 0.05, 0.07]], tau: 0.75, atk: 0.0008, mallet: 0.05 },
  vibes: { p: [[1, 1, 1], [4.0, 0.2, 0.3], [10.0, 0.025, 0.08]], tau: 1.3, atk: 0.003, trem: 5.0 },
  celesta: { p: [[1, 1, 1], [2.0, 0.35, 0.4], [3.0, 0.09, 0.2], [4.02, 0.05, 0.1]], tau: 0.8, atk: 0.002 },
  marimba: { p: [[1, 1, 1], [3.93, 0.15, 0.22], [9.2, 0.025, 0.06]], tau: 0.42, atk: 0.0025, mallet: 0.06 },
};

export function bell(rng, f, dur, vel = 1, kind = "soft", o = {}) {
  const P = BELLS[kind];
  const tau = P.tau * clamp(Math.pow(660 / f, 0.35), 0.5, 2) * (o.tauScale ?? 1);
  const n = nsamp(Math.min(9, tau * 6 + 0.05));
  const out = new Float32Array(n);
  for (const [r, a, d] of P.p) {
    const fr = f * r * (1 + rng.bi() * 0.0006);
    if (fr > 8500) continue;
    const bright = r > 1.5 ? Math.pow(vel, 1.4) : 1;
    addPartial(out, fr, a * bright, tau * d, rng.r() * TAU, P.atk);
  }
  if (P.trem) for (let i = 0; i < n; i++) out[i] *= 1 - 0.22 * (0.5 - 0.5 * Math.cos((TAU * P.trem * i) / SR));
  if (P.mallet) {
    const m = Math.round(0.012 * SR);
    const nz = noise(rng, m);
    filt(nz, bq("lp", Math.min(5000, f * 3), 0.7));
    for (let i = 0; i < m; i++) out[i] += nz[i] * P.mallet * Math.exp(-i / (0.002 * SR));
  }
  if (o.damp) release(out, dur, 0.08);
  filt(out, bq("lp", 8000, 0.6));
  return normalize(fadeEdges(out, 0.05), vel);
}

/** Simple piano-like tone: inharmonic partials, two-stage decay, hammer thump. */
export function piano(rng, f, dur, vel = 1) {
  const n = nsamp(Math.min(7, dur + 1.2));
  const out = new Float32Array(n);
  const Bc = 0.00012 * Math.pow(f / 220, 0.8);
  const K = clamp(Math.floor(7000 / f), 3, 22);
  const baseTau = clamp(1.6 * Math.pow(110 / f, 0.5), 0.35, 2.4);
  for (let k = 1; k <= K; k++) {
    const fk = f * k * Math.sqrt(1 + Bc * k * k);
    const amp = (1 / Math.pow(k, 1.1)) * Math.exp(-(k - 1) * (1 - vel) * 0.35) * (Math.abs(Math.sin(Math.PI * k * 0.12)) + 0.15);
    const tau = baseTau / (1 + 0.3 * (k - 1));
    const ph = rng.r() * TAU;
    addPartial(out, fk, amp * 0.62, tau * 0.35, ph, 0.002);
    addPartial(out, fk * cents(0.9), amp * 0.38, tau * 1.7, ph, 0.002);
  }
  const hn = Math.round(0.02 * SR);
  const h = noise(rng, hn);
  filt(h, bq("lp", 1800, 0.7));
  for (let i = 0; i < hn; i++) out[i] += h[i] * 0.06 * Math.exp(-i / (0.004 * SR));
  release(out, dur, 0.09);
  filt(out, bq("lp", 6500, 0.6));
  return normalize(fadeEdges(out), vel);
}

/** Subtractive synth pluck: two detuned saws, enveloped lowpass. */
export function synthPluck(rng, f, dur, vel = 1, o = {}) {
  const { cut = 1, decay = 0.38 } = o;
  const n = nsamp(dur + 0.5);
  const out = new Float32Array(n);
  osc(sawTable(f, 7000), f * cents(-7), n, rng.r(), out, 0.5);
  osc(sawTable(f, 7000), f * cents(7), n, rng.r(), out, 0.5);
  svfLP(out, (i) => f * 1.3 + Math.min(4200, f * 8) * cut * Math.exp(-i / (0.11 * SR)), 0.9);
  for (let i = 0; i < n; i++) out[i] *= Math.min(1, i / (0.003 * SR)) * Math.exp(-i / (decay * SR));
  release(out, dur, 0.06);
  filt(out, bq("hp", 90, 0.7));
  return normalize(fadeEdges(out), vel);
}

/* =================== Percussion =================== */

function sweepSine(n, f0, f1, fTau, aTau, bend = 0, bendTau = 0.1) {
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const fr = (f1 + (f0 - f1) * Math.exp(-t / fTau)) * (1 + bend * (1 - Math.exp(-t / bendTau)));
    ph += (TAU * fr) / SR;
    out[i] = Math.sin(ph) * Math.exp(-t / aTau) * Math.min(1, t / 0.0015);
  }
  return out;
}

function noiseHit(rng, sec, type, f, q, tau, atk = 0.0005) {
  const n = nsamp(sec);
  const x = noise(rng, n);
  filt(x, bq(type, f, q));
  if (type === "bp") filt(x, bq("bp", f, q));
  for (let i = 0; i < n; i++) x[i] *= Math.min(1, i / (atk * SR + 1)) * Math.exp(-i / (tau * SR));
  return normalize(x);
}

export function kick(rng, vel = 1, tone = 1) {
  const n = nsamp(0.6);
  const out = sweepSine(n, 120 * tone, 46 * tone, 0.035, 0.26);
  const c = noiseHit(rng, 0.02, "lp", 1500, 0.7, 0.003);
  mixInto(out, c, 0.12);
  return normalize(fadeEdges(out), vel);
}

/** Dholak left (bass) head: pitched boom with optional upward slide (ghe). */
export function dholakBass(rng, vel = 1, f = 98, bend = 0) {
  const n = nsamp(0.7);
  const out = sweepSine(n, f * 1.45, f, 0.025, bend ? 0.34 : 0.24, bend, 0.09);
  mixInto(out, noiseHit(rng, 0.04, "lp", 450, 0.7, 0.008), 0.25);
  return normalize(fadeEdges(out), vel);
}

/** Dholak right (treble) head. kind: "na" ringing slap, "tit" short ghost. */
export function dholakTreble(rng, vel = 1, f = 430, kind = "na") {
  const n = nsamp(0.4);
  const out = new Float32Array(n);
  if (kind === "na") {
    addPartial(out, f, 1, 0.07, 0, 0.0008);
    addPartial(out, f * 1.62, 0.45, 0.045, 0, 0.0008);
    addPartial(out, f * 2.31, 0.2, 0.03, 0, 0.0008);
    mixInto(out, noiseHit(rng, 0.05, "bp", 2300, 1.2, 0.012), 0.55);
  } else {
    addPartial(out, f * 1.2, 0.5, 0.025, 0, 0.0008);
    mixInto(out, noiseHit(rng, 0.04, "bp", 2800, 1.2, 0.008), 0.9);
  }
  filt(out, bq("lp", 6000, 0.7));
  return normalize(fadeEdges(out), vel);
}

/** Tabla dayan (pitched to Sa). kind: "na" ring, "tin" open, "te" muted. */
export function tabla(rng, f, vel = 1, kind = "na") {
  const n = nsamp(0.9);
  const out = new Float32Array(n);
  if (kind === "te") {
    addPartial(out, f * 2, 0.4, 0.02, 0, 0.0006);
    mixInto(out, noiseHit(rng, 0.05, "bp", 2400, 1, 0.01), 1);
  } else {
    const amps = kind === "tin" ? [1, 0.6, 0.25, 0.12, 0.05] : [0.5, 1, 0.55, 0.32, 0.18];
    const dec = kind === "tin" ? [0.32, 0.22, 0.14, 0.09, 0.06] : [0.2, 0.17, 0.12, 0.08, 0.05];
    amps.forEach((a, i) => addPartial(out, f * (i + 1) * (1 + rng.bi() * 0.002), a, dec[i], 0, 0.0007));
    mixInto(out, noiseHit(rng, 0.03, "bp", 3000, 1, 0.005), 0.35);
  }
  filt(out, bq("lp", 6500, 0.7));
  return normalize(fadeEdges(out), vel);
}

/** Tabla bayan: low resonant stroke with a gliding pitch (ge / ghe). */
export function bayan(rng, vel = 1, f = 82, bend = 0.25) {
  const n = nsamp(0.9);
  const out = sweepSine(n, f * 1.25, f, 0.03, 0.38, bend, 0.13);
  mixInto(out, noiseHit(rng, 0.03, "lp", 350, 0.7, 0.006), 0.2);
  return normalize(fadeEdges(out), vel);
}

/** Dhol: deep dagga side and a thin stick (tilli) side. */
export function dhol(rng, vel = 1, side = "dagga") {
  if (side === "dagga") {
    const n = nsamp(0.8);
    const out = sweepSine(n, 115, 66, 0.03, 0.33);
    mixInto(out, noiseHit(rng, 0.06, "lp", 380, 0.7, 0.012), 0.35);
    return normalize(fadeEdges(out), vel);
  }
  const n = nsamp(0.25);
  const out = new Float32Array(n);
  addPartial(out, 560, 0.5, 0.04, 0, 0.0006);
  mixInto(out, noiseHit(rng, 0.1, "bp", 1500, 1.3, 0.02), 1);
  return normalize(fadeEdges(out), vel);
}

export function clap(rng, vel = 1) {
  const n = nsamp(0.35);
  const out = new Float32Array(n);
  [0, 0.009, 0.019, 0.028].forEach((o, j) => {
    const h = noiseHit(rng, j === 3 ? 0.3 : 0.03, "bp", 1150, 0.9, j === 3 ? 0.09 : 0.006);
    mixInto(out, h, j === 3 ? 1 : 0.7, Math.round(o * SR));
  });
  filt(out, bq("lp", 5000, 0.7));
  return normalize(fadeEdges(out), vel);
}

export function snap(rng, vel = 1) {
  const out = noiseHit(rng, 0.12, "bp", 2200, 1.6, 0.022);
  addPartial(out, 1700, 0.3, 0.012, 0, 0.0005);
  filt(out, bq("lp", 6000, 0.7));
  return normalize(fadeEdges(out), vel);
}

/** Brushed snare. kind: "tap" (short slap) or "swish" (sustained sweep). */
export function brush(rng, vel = 1, kind = "tap") {
  const len = kind === "tap" ? 0.22 : 0.45;
  const n = nsamp(len);
  const x = noise(rng, n);
  filt(x, bq("hp", 700, 0.7));
  filt(x, bq("lp", 4800, 0.7));
  filt(x, bq("lp", 6000, 0.6));
  const atk = kind === "tap" ? 0.004 : 0.12, tau = kind === "tap" ? 0.06 : 0.12;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    x[i] *= t < atk ? t / atk : Math.exp(-(t - atk) / tau);
  }
  if (kind === "tap") addPartial(x, 190, 0.25, 0.05, 0, 0.001);
  return normalize(fadeEdges(x), vel);
}

export function shaker(rng, vel = 1) {
  const out = noiseHit(rng, 0.12, "bp", 4200, 1.1, 0.03, 0.012);
  filt(out, bq("lp", 7000, 0.7));
  return normalize(fadeEdges(out), vel);
}

export function hat(rng, vel = 1) {
  const out = noiseHit(rng, 0.08, "bp", 6500, 0.9, 0.018);
  filt(out, bq("lp", 8500, 0.7));
  return normalize(fadeEdges(out), vel);
}

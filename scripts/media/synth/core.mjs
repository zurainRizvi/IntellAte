/**
 * Core DSP helpers for the offline card-music synthesiser.
 * Pure JS, no dependencies. Everything is deterministic given a seed.
 */
export const SR = 44100;
export const TAU = Math.PI * 2;

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const cents = (c) => Math.pow(2, c / 1200);
export const nsamp = (s) => Math.max(1, Math.ceil(s * SR));

/** FNV-1a string hash → uint32 seed. */
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Seeded PRNG (mulberry32). */
export class Rng {
  constructor(seed) {
    this.s = seed >>> 0;
  }
  r() {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  bi() {
    return this.r() * 2 - 1;
  }
  range(a, b) {
    return a + (b - a) * this.r();
  }
  int(a, b) {
    return Math.floor(this.range(a, b + 1));
  }
  pick(arr) {
    return arr[Math.floor(this.r() * arr.length)];
  }
  chance(p) {
    return this.r() < p;
  }
}

/* ---------------- filters ---------------- */

/** RBJ biquad coefficients. type: lp hp bp peak hs ls */
export function bq(type, f, q = Math.SQRT1_2, gainDb = 0) {
  const w = (TAU * Math.min(f, SR * 0.47)) / SR;
  const cs = Math.cos(w);
  const sn = Math.sin(w);
  const al = sn / (2 * q);
  const A = Math.pow(10, gainDb / 40);
  let b0, b1, b2, a0, a1, a2;
  switch (type) {
    case "lp":
      b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al;
      break;
    case "hp":
      b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al;
      break;
    case "bp":
      b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al;
      break;
    case "peak":
      b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A;
      break;
    case "hs": {
      const s = 2 * Math.sqrt(A) * al;
      b0 = A * (A + 1 + (A - 1) * cs + s); b1 = -2 * A * (A - 1 + (A + 1) * cs); b2 = A * (A + 1 + (A - 1) * cs - s);
      a0 = A + 1 - (A - 1) * cs + s; a1 = 2 * (A - 1 - (A + 1) * cs); a2 = A + 1 - (A - 1) * cs - s;
      break;
    }
    case "ls": {
      const s = 2 * Math.sqrt(A) * al;
      b0 = A * (A + 1 - (A - 1) * cs + s); b1 = 2 * A * (A - 1 - (A + 1) * cs); b2 = A * (A + 1 - (A - 1) * cs - s);
      a0 = A + 1 + (A - 1) * cs + s; a1 = -2 * (A - 1 + (A + 1) * cs); a2 = A + 1 + (A - 1) * cs - s;
      break;
    }
    default:
      throw new Error("bq type " + type);
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

/** In-place transposed direct form II biquad. */
export function filt(x, c) {
  let z1 = 0, z2 = 0;
  const { b0, b1, b2, a1, a2 } = c;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    const y = b0 * xi + z1;
    z1 = b1 * xi - a1 * y + z2;
    z2 = b2 * xi - a2 * y;
    x[i] = y;
  }
  return x;
}

/** Time-varying state-variable lowpass (Simper TPT). fc(i) → Hz. */
export function svfLP(x, fc, q = 0.8) {
  let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0;
  const k = 1 / q;
  for (let i = 0; i < x.length; i++) {
    if ((i & 15) === 0) {
      const g = Math.tan((Math.PI * clamp(fc(i), 20, SR * 0.45)) / SR);
      a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
    }
    const v3 = x[i] - ic2;
    const v1 = a1 * ic1 + a2 * v3;
    const v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    x[i] = v2;
  }
  return x;
}

/* ---------------- generators ---------------- */

export function noise(rng, n) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rng.bi();
  return out;
}

/**
 * Add a decaying sine partial into `out` (recursive rotation oscillator).
 * tau = amplitude time constant in seconds.
 */
export function addPartial(out, f, amp, tau, phase = 0, atk = 0.002, start = 0) {
  if (f <= 0 || f >= SR * 0.45 || amp === 0) return;
  const w = (TAU * f) / SR;
  const cr = Math.cos(w), ci = Math.sin(w);
  let re = Math.cos(phase), im = Math.sin(phase);
  const dec = Math.exp(-1 / (tau * SR));
  const n = Math.min(out.length - start, Math.ceil(tau * SR * 7.5));
  const atkN = Math.max(1, Math.round(atk * SR));
  let env = amp;
  for (let i = 0; i < n; i++) {
    const a = i < atkN ? i / atkN : 1;
    out[start + i] += env * a * im;
    const nr = re * cr - im * ci;
    im = re * ci + im * cr;
    re = nr;
    env *= dec;
    if ((i & 1023) === 1023) {
      const m = 1 / Math.sqrt(re * re + im * im);
      re *= m; im *= m;
    }
  }
}

const TABLE = 4096;
const tableCache = new Map();
/** Single-cycle wavetable from harmonic amplitudes (index 0 = fundamental). */
export function tableFromAmps(amps, key) {
  if (key && tableCache.has(key)) return tableCache.get(key);
  const t = new Float32Array(TABLE + 1);
  for (let k = 0; k < amps.length; k++) {
    const a = amps[k];
    if (!a) continue;
    for (let i = 0; i < TABLE; i++) t[i] += a * Math.sin((TAU * (k + 1) * i) / TABLE);
  }
  let m = 0;
  for (let i = 0; i < TABLE; i++) m = Math.max(m, Math.abs(t[i]));
  for (let i = 0; i < TABLE; i++) t[i] /= m || 1;
  t[TABLE] = t[0];
  if (key) tableCache.set(key, t);
  return t;
}

/** Band-limited sawtooth table with harmonics up to maxHz for fundamental f. */
export function sawTable(f, maxHz = 9000) {
  const nh = clamp(Math.floor(maxHz / f), 1, 200);
  const amps = [];
  for (let k = 1; k <= nh; k++) {
    // Lanczos sigma to soften Gibbs ringing
    const sig = k === 1 ? 1 : Math.sin((Math.PI * k) / (nh + 1)) / ((Math.PI * k) / (nh + 1));
    amps.push((sig / k) * (k % 2 ? 1 : -1));
  }
  return tableFromAmps(amps, "saw" + nh);
}

/** Wavetable oscillator. freq: number or Float32Array (per sample). */
export function osc(table, freq, n, phase0 = 0, out = new Float32Array(n), gain = 1) {
  let ph = phase0 * TABLE;
  const isArr = typeof freq !== "number";
  const inc0 = isArr ? 0 : (freq * TABLE) / SR;
  for (let i = 0; i < n; i++) {
    const ip = ph | 0;
    const fr = ph - ip;
    out[i] += gain * (table[ip] + (table[ip + 1] - table[ip]) * fr);
    ph += isArr ? (freq[i] * TABLE) / SR : inc0;
    if (ph >= TABLE) ph -= TABLE;
  }
  return out;
}

/* ---------------- buffer utilities ---------------- */

export function normalize(buf, peak = 1) {
  let m = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > m) m = a;
  }
  if (m > 0) {
    const g = peak / m;
    for (let i = 0; i < buf.length; i++) buf[i] *= g;
  }
  return buf;
}

/** Fade the last `sec` seconds to exactly zero (and first ms in from zero). */
export function fadeEdges(buf, sec = 0.03, inSec = 0.0005) {
  const n = buf.length;
  const fn = Math.min(n, Math.round(sec * SR));
  for (let i = 0; i < fn; i++) buf[n - 1 - i] *= i / fn;
  const inn = Math.min(n, Math.round(inSec * SR));
  for (let i = 0; i < inn; i++) buf[i] *= i / inn;
  return buf;
}

/** Exponential release starting at startSec. */
export function release(buf, startSec, relSec) {
  const s = Math.max(0, Math.floor(startSec * SR));
  const k = Math.exp(-1 / (relSec * SR));
  let g = 1;
  for (let i = s; i < buf.length; i++) {
    g *= k;
    buf[i] *= g;
  }
  return buf;
}

export function mixInto(dst, src, gain = 1, offset = 0) {
  const n = Math.min(src.length, dst.length - offset);
  for (let i = 0; i < n; i++) dst[offset + i] += src[i] * gain;
  return dst;
}

export function removeDC(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i];
  const m = s / buf.length;
  for (let i = 0; i < buf.length; i++) buf[i] -= m;
  return buf;
}

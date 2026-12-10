/**
 * Loop-safe mastering: reverb, EQ, loudness normalisation and limiting.
 * Every stateful process runs over two concatenated copies of the loop and
 * keeps the second copy, so filter/reverb state at the loop join is exactly
 * what it would be if the track kept playing — the join is seamless.
 */
import { SR, bq, filt } from "./core.mjs";

function twice(x) {
  const y = new Float32Array(x.length * 2);
  y.set(x, 0);
  y.set(x, x.length);
  return y;
}
const secondHalf = (y) => y.slice(y.length / 2);

/** Freeverb (Jezar) stereo, with pre-delay. */
export function freeverb(inL, inR, { room = 0.8, damp = 0.35, width = 1, pre = 0.02 } = {}) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const aps = [556, 441, 341, 225];
  const spread = 23;
  const fb = room * 0.28 + 0.7;
  const d1 = damp * 0.4, d2 = 1 - d1;
  const n = inL.length;
  const preN = Math.round(pre * SR);
  const input = new Float32Array(n);
  for (let i = preN; i < n; i++) input[i] = (inL[i - preN] + inR[i - preN]) * 0.015;
  const outs = [0, spread].map((off) => {
    const out = new Float32Array(n);
    for (const len of combs) {
      const L = len + off;
      const buf = new Float32Array(L);
      let idx = 0, store = 0;
      for (let i = 0; i < n; i++) {
        const y = buf[idx];
        store = y * d2 + store * d1;
        buf[idx] = input[i] + store * fb;
        out[i] += y;
        if (++idx >= L) idx = 0;
      }
    }
    for (const len of aps) {
      const L = len + off;
      const buf = new Float32Array(L);
      let idx = 0;
      for (let i = 0; i < n; i++) {
        const bo = buf[idx];
        const y = -out[i] + bo;
        buf[idx] = out[i] + bo * 0.5;
        out[i] = y;
        if (++idx >= L) idx = 0;
      }
    }
    return out;
  });
  const w1 = width / 2 + 0.5, w2 = (1 - width) / 2;
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = (outs[0][i] * w1 + outs[1][i] * w2) * 3;
    R[i] = (outs[1][i] * w1 + outs[0][i] * w2) * 3;
  }
  return [L, R];
}

/* ---------- BS.1770 integrated loudness ---------- */

function kWeight(x) {
  // pyloudnorm-style K-weighting coefficients derived for SR
  const shelf = (() => {
    const G = 3.999843853973347, Q = 0.7071752369554196, fc = 1681.974450955533;
    const A = Math.pow(10, G / 40), w = (2 * Math.PI * fc) / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w);
    const b0 = A * (A + 1 + (A - 1) * c + 2 * Math.sqrt(A) * al), b1 = -2 * A * (A - 1 + (A + 1) * c), b2 = A * (A + 1 + (A - 1) * c - 2 * Math.sqrt(A) * al);
    const a0 = A + 1 - (A - 1) * c + 2 * Math.sqrt(A) * al, a1 = 2 * (A - 1 - (A + 1) * c), a2 = A + 1 - (A - 1) * c - 2 * Math.sqrt(A) * al;
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
  })();
  const hp = (() => {
    const Q = 0.5003270373238773, fc = 38.13547087602444;
    const w = (2 * Math.PI * fc) / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w);
    const a0 = 1 + al;
    return { b0: 1 / a0, b1: -2 / a0, b2: 1 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0 };
  })();
  const y = Float32Array.from(x);
  filt(y, shelf);
  filt(y, hp);
  return y;
}

export function lufs(L, R) {
  // measured on two loop copies' second half to avoid filter start-up
  const kl = secondHalf(kWeight(twice(L))), kr = secondHalf(kWeight(twice(R)));
  const n = kl.length, blk = Math.round(0.4 * SR), hop = Math.round(0.1 * SR);
  const z = [];
  // loop is periodic: let blocks wrap around
  const csL = new Float64Array(n + 1), csR = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { csL[i + 1] = csL[i] + kl[i] * kl[i]; csR[i + 1] = csR[i] + kr[i] * kr[i]; }
  const sum = (cs, a, b) => (b <= n ? cs[b] - cs[a] : cs[n] - cs[a] + cs[b - n]);
  for (let s = 0; s < n; s += hop) z.push((sum(csL, s, s + blk) + sum(csR, s, s + blk)) / blk);
  const ld = (p) => -0.691 + 10 * Math.log10(p);
  const abs = z.filter((p) => ld(p) > -70);
  const relT = ld(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const g = abs.filter((p) => ld(p) > relT);
  return ld(g.reduce((a, b) => a + b, 0) / g.length);
}

/* ---------- lookahead peak limiter (loop-safe) ---------- */

export function limit(L, R, ceilingDb = -1.5, relSec = 0.12, laSec = 0.004) {
  const c = Math.pow(10, ceilingDb / 20);
  const L2 = twice(L), R2 = twice(R);
  const n = L2.length, la = Math.round(laSec * SR);
  const req = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(L2[i]), Math.abs(R2[i]));
    req[i] = p > c ? c / p : 1;
  }
  // backward ramp so gain reaches the required value by the peak
  const tgt = Float32Array.from(req);
  for (let i = n - 1; i >= 0; i--) {
    if (req[i] < 1) {
      for (let j = 1; j <= la && i - j >= 0; j++) {
        const v = req[i] + ((1 - req[i]) * j) / (la + 1);
        if (v < tgt[i - j]) tgt[i - j] = v;
        else break;
      }
    }
  }
  const kr = 1 - Math.exp(-1 / (relSec * SR));
  let g = 1, gMin = 1, over1 = 0;
  for (let i = 0; i < n; i++) {
    if (tgt[i] < g) g = tgt[i];
    else g += kr * (tgt[i] - g);
    if (g < gMin) gMin = g;
    if (g < 0.891) over1++;
    L2[i] *= g;
    R2[i] *= g;
  }
  limit.stats = { maxGrDb: -20 * Math.log10(gMin), pctOver1dB: (100 * over1) / n };
  return [secondHalf(L2), secondHalf(R2)];
}

/**
 * Full master: dry + reverb(wet) → tone shaping → loudness → limiter.
 */
export function masterSong(song, { room = 0.8, damp = 0.4, width = 0.9, pre = 0.02, wet = 0.9, targetLufs = -16, ceiling = -2.4, tilt = [] } = {}) {
  const [wl, wr] = freeverb(twice(song.wet[0]), twice(song.wet[1]), { room, damp, width, pre });
  const N = song.N;
  let L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    L[i] = song.dry[0][i] + wl[N + i] * wet;
    R[i] = song.dry[1][i] + wr[N + i] * wet;
  }
  // EQ: DC/rumble cut, tame top end, optional per-track tilt
  const eq = [bq("hp", 32, 0.7), bq("hp", 32, 0.7), bq("hs", 7500, 0.7, -3), bq("lp", 12500, 0.7), ...tilt];
  [L, R] = [L, R].map((ch) => {
    const y = twice(ch);
    for (const c of eq) filt(y, c);
    return secondHalf(y);
  });
  // loudness: iterate gain + limiter until integrated loudness is on target
  let gain = Math.pow(10, (targetLufs - lufs(L, R)) / 20);
  let outL, outR, measured;
  for (let it = 0; it < 6; it++) {
    const gl = L.map((x) => x * gain), gr = R.map((x) => x * gain);
    [outL, outR] = limit(gl, gr, ceiling);
    measured = lufs(outL, outR);
    const err = targetLufs - measured;
    if (Math.abs(err) < 0.05) break;
    gain *= Math.pow(10, err / 20);
  }
  return { L: outL, R: outR, lufs: measured, limiter: limit.stats };
}

/** 32-bit float stereo WAV. */
export function wavBuffer(L, R) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 8);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 8, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(3, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 8, 28);
  buf.writeUInt16LE(8, 32);
  buf.writeUInt16LE(32, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) {
    buf.writeFloatLE(L[i], 44 + i * 8);
    buf.writeFloatLE(R[i], 48 + i * 8);
  }
  return buf;
}
